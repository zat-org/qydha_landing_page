/**
 * Legacy mutations never threw — failures were exposed through `error` / `status`.
 * `useAppMutationRequest.fetchREQ` already swallows errors; this helper remains
 * for adapting multi-arg call sites onto a single-variable mutate function.
 */
export function safeMutate<TVars, TData>(
  mutate: (vars: TVars) => Promise<TData | undefined>,
): (vars: TVars) => Promise<void> {
  return async (vars: TVars) => {
    await mutate(vars);
  };
}
