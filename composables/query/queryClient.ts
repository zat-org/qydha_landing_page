import { QueryClient, type QueryKey } from "@tanstack/vue-query";

export const appQueryDefaultOptions = {
  queries: {
    staleTime: 45_000,
    retry: 1,
    refetchOnWindowFocus: true,
  },
  mutations: {
    retry: 0,
  },
} as const;

/** Shared browser client — used by the vue-query plugin and auth/401 cache clears. */
export const appQueryClient = new QueryClient({
  defaultOptions: appQueryDefaultOptions,
});

export function createAppQueryClient() {
  return new QueryClient({
    defaultOptions: appQueryDefaultOptions,
  });
}

export function clearAppQueries() {
  appQueryClient.clear();
}

export function invalidateAppQueries(queryKey: QueryKey) {
  return appQueryClient.invalidateQueries({ queryKey });
}
