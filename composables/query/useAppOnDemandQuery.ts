import type { QueryKey } from "@tanstack/vue-query";
import type { MaybeRefOrGetter } from "vue";
import { useAppQuery, type ApiResponse } from "./useAppQuery";

type OnDemandOptions<TData> = {
  /** Reactive key (usually a computed that includes the request params). */
  queryKey: MaybeRefOrGetter<QueryKey>;
  queryFn: () => Promise<ApiResponse<TData> | TData>;
  /** Unwrap backend `{ data, message }` envelope (default true). */
  unwrap?: boolean;
  /** Start fetching right away (default `false`, like `{ immediate: false }`). */
  immediate?: boolean;
  staleTime?: number;
  retry?: boolean | number;
  refetchOnWindowFocus?: boolean | "always";
};

/**
 * Query that only starts after `load()` / `execute()` is called
 * (legacy `{ immediate: false }` behaviour). Pass `immediate: true` to start
 * on creation while still supporting `execute()` with changed params.
 *
 * Once started it is a normal active query: it refetches when its reactive
 * `queryKey` changes and when invalidated with `invalidateAppQueries`.
 *
 * `pending` is true for any in-flight fetch after start (including re-execute),
 * so call-site loading indicators stay correct.
 */
export function useAppOnDemandQuery<TData>(options: OnDemandOptions<TData>) {
  const {
    immediate = false,
    retry = false,
    unwrap,
    staleTime,
    refetchOnWindowFocus,
    queryKey,
    queryFn,
  } = options;
  const started = ref(immediate);

  const query = useAppQuery<TData>({
    queryKey,
    queryFn,
    enabled: started,
    retry,
    unwrap,
    staleTime,
    refetchOnWindowFocus,
  });

  const pending = computed(() => started.value && query.isFetching.value);
  const status = computed(() =>
    started.value ? query.status.value : ("idle" as const),
  );

  const load = async () => {
    started.value = true;
    // let the reactive key/enabled flag reach the observer first
    await nextTick();
    // `cancelRefetch: false` re-uses the in-flight request started by the key change
    return query.refresh({ cancelRefetch: false });
  };

  return {
    data: query.data,
    pending,
    error: query.error,
    refresh: load,
    status,
    execute: load,
    load,
    isFetching: query.isFetching,
    isSuccess: query.isSuccess,
    isError: query.isError,
    suspense: query.suspense,
  };
}

/**
 * Legacy awaited-async-data semantics: wait for the first fetch
 * (client only) when there is no cached data yet. Never throws.
 */
export async function awaitInitialQuery(query: {
  data: Ref<unknown>;
  refresh: (options?: { cancelRefetch?: boolean }) => Promise<unknown>;
}) {
  if (!import.meta.client || query.data.value !== undefined) return;
  await nextTick();
  await query.refresh({ cancelRefetch: false });
}
