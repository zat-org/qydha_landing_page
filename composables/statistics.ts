import type { MainApplicationStatistics } from "~/models/mainApplicationStatistics";
import { useAppQuery } from "~/composables/query/useAppQuery";
import { appKeys } from "~/composables/queryKeys";

export function useMainApplicationStatistics() {
  const { $api } = useNuxtApp();

  return useAppQuery<MainApplicationStatistics>({
    queryKey: appKeys.mainApplicationStatistics,
    queryFn: () => $api("/statistcs/main-application"),
  });
}
