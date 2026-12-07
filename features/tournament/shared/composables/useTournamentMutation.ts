import {
  useAppMutationRequest,
  type MutationError,
} from "~/composables/query/useAppMutation";

type TournamentMutationOptions<TArgs extends unknown[], TData> = {
  /** Runs inside the vue-query mutation `onSuccess` (awaited before `status` becomes "success"). */
  onSuccess?: (data: TData, args: TArgs) => unknown;
};

/**
 * Positional-args wrapper around `useAppMutationRequest`.
 *
 * - Keeps the legacy `{ pending, status, error, fetchREQ }` shape.
 * - `fetchREQ` never rejects; `status` / `error` mirror the inner mutation so
 *   `await fetchREQ(...); if (status.value === "success")` keeps working.
 * - Cache invalidation belongs in `options.onSuccess` via `invalidateAppQueries`.
 */
export function useTournamentMutation<
  TArgs extends unknown[] = [],
  TData = unknown,
>(
  mutationFn: (...args: TArgs) => Promise<TData>,
  options: TournamentMutationOptions<TArgs, TData> = {},
) {
  const { onSuccess } = options;
  const mutation = useAppMutationRequest<TArgs, TData>(
    (args: TArgs) => mutationFn(...args),
    onSuccess
      ? {
          onSuccess: (data: TData, args: TArgs) => onSuccess(data, args),
        }
      : undefined,
  );

  const fetchREQ = async (...args: TArgs): Promise<void> => {
    await mutation.fetchREQ(args);
  };

  return {
    pending: mutation.pending,
    status: mutation.status,
    error: mutation.error as Ref<MutationError | null>,
    fetchREQ,
  };
}
