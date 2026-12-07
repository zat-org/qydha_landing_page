import {
  useMutation,
  type UseMutationOptions,
} from "@tanstack/vue-query";

export type MutationError = {
  message?: string;
  statusCode?: number;
  data?: {
    code?: string;
    message?: string;
    traceId?: string;
    errors?: Record<string, string[] | string>;
    data?: { errors?: Record<string, string[] | string> };
  };
};

type MutationStatus = "idle" | "pending" | "success" | "error";

/**
 * Primary mutation helper. `fetchREQ` is mutateAsync for call-site compatibility.
 * Status/pending/error update synchronously so
 * `await fetchREQ(); if (status.value === "success")` keeps working.
 */
export function useAppMutationRequest<TVariables = void, TData = unknown>(
  mutationFn: (variables: TVariables) => Promise<TData>,
  options?: Omit<
    UseMutationOptions<TData, MutationError, TVariables, unknown>,
    "mutationFn"
  >,
) {
  const mutation = useMutation<TData, MutationError, TVariables>({
    mutationFn,
    ...options,
  });

  const pending = ref(false);
  const status = ref<MutationStatus>("idle");
  const error = ref<MutationError | null>(null);
  const data = ref<TData | undefined>(undefined) as Ref<TData | undefined>;

  const fetchREQ = async (variables: TVariables): Promise<TData | undefined> => {
    pending.value = true;
    status.value = "pending";
    error.value = null;
    try {
      const result = await mutation.mutateAsync(variables);
      data.value = result;
      status.value = "success";
      return result;
    } catch (err) {
      status.value = "error";
      error.value = err as MutationError;
      return undefined;
    } finally {
      pending.value = false;
    }
  };

  return {
    data,
    pending,
    status,
    error,
    fetchREQ,
    mutateAsync: mutation.mutateAsync,
    mutate: mutation.mutate,
    reset: () => {
      pending.value = false;
      status.value = "idle";
      error.value = null;
      data.value = undefined;
      mutation.reset();
    },
    isSuccess: computed(() => status.value === "success"),
    isError: computed(() => status.value === "error"),
  };
}

/**
 * Callback-style mutation matching the old useMutationRequest().execute API.
 * Prefer useAppMutationRequest when the mutation has typed variables.
 */
export function useAppMutation() {
  const pending = ref(false);
  const status = ref<MutationStatus>("idle");
  const error = ref<MutationError | null>(null);

  const execute = async (request: () => Promise<void>) => {
    pending.value = true;
    status.value = "pending";
    error.value = null;
    try {
      await request();
      status.value = "success";
    } catch (err) {
      status.value = "error";
      error.value = err as MutationError;
    } finally {
      pending.value = false;
    }
  };

  return { pending, status, error, execute };
}
