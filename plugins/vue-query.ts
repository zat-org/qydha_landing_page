import { VueQueryPlugin } from "@tanstack/vue-query";
import {
  appQueryClient,
  createAppQueryClient,
} from "~/composables/query/queryClient";

/**
 * Universal plugin so `useQuery` / `useMutation` can register during SSR.
 * Server gets a fresh client per request (no cross-request cache leaks).
 * Browser reuses the shared `appQueryClient` (auth/401 clears + invalidation).
 */
export default defineNuxtPlugin((nuxtApp) => {
  const queryClient = import.meta.server
    ? createAppQueryClient()
    : appQueryClient;

  nuxtApp.vueApp.use(VueQueryPlugin, { queryClient });
});
