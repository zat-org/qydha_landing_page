import {
  useQuery,
  type QueryFunctionContext,
  type QueryKey,
} from "@tanstack/vue-query";
import type { MaybeRefOrGetter } from "vue";

export type ApiResponse<T> = {
  data: T;
  message?: string;
};

type AppQueryOptions<TData> = {
  queryKey: MaybeRefOrGetter<QueryKey>;
  queryFn: (
    ctx: QueryFunctionContext,
  ) => Promise<ApiResponse<TData> | TData>;
  /** Unwrap backend `{ data, message }` envelope (default true). */
  unwrap?: boolean;
  enabled?: MaybeRefOrGetter<boolean>;
  staleTime?: number;
  retry?: boolean | number;
  refetchOnWindowFocus?: boolean | "always";
};

function isApiEnvelope(
  result: unknown,
): result is ApiResponse<unknown> {
  if (result === null || typeof result !== "object" || !("data" in result)) {
    return false;
  }
  const keys = Object.keys(result);
  return keys.every((key) => key === "data" || key === "message");
}

function unwrapResponse<TData>(
  result: ApiResponse<TData> | TData,
  unwrap: boolean,
): TData {
  if (unwrap && isApiEnvelope(result)) {
    return result.data as TData;
  }
  return result as TData;
}

/**
 * Client-only useQuery wrapper with API envelope unwrap and
 * legacy-friendly `{ data, pending, error, refresh, status, execute }`.
 *
 * `pending` / `"pending"` status cover the initial fetch only. Background
 * refetch keeps `"success"` so list UIs do not flash empty.
 */
export function useAppQuery<TData>(options: AppQueryOptions<TData>) {
  const {
    queryKey,
    queryFn,
    unwrap = true,
    enabled = true,
    staleTime,
    retry,
    refetchOnWindowFocus,
  } = options;

  const query = useQuery<TData, Error>({
    queryKey: computed(() => toValue(queryKey)),
    queryFn: async (ctx) => unwrapResponse(await queryFn(ctx), unwrap),
    enabled: computed(() => import.meta.client && toValue(enabled)),
    ...(staleTime !== undefined ? { staleTime } : {}),
    ...(retry !== undefined ? { retry } : {}),
    ...(refetchOnWindowFocus !== undefined ? { refetchOnWindowFocus } : {}),
  });

  const isFetching = computed(() => query.fetchStatus.value === "fetching");
  const isInitialFetch = computed(
    () => isFetching.value && !query.isFetched.value,
  );

  const status = computed(() => {
    if (isInitialFetch.value) return "pending";
    if (query.isError.value) return "error";
    if (query.isSuccess.value) return "success";
    return "idle";
  });

  const pending = computed(() => isInitialFetch.value);

  const refresh = (opts?: { cancelRefetch?: boolean }) =>
    query.refetch(opts);

  const execute = async () => refresh({ cancelRefetch: false });

  return {
    data: query.data,
    pending,
    error: query.error,
    refresh,
    status,
    execute,
    isFetching,
    isSuccess: query.isSuccess,
    isError: query.isError,
    suspense: query.suspense,
  };
}
