import type { MainApplicationStatistics } from "~/models/mainApplicationStatistics";

export function useMainApplicationStatistics() {
  const { $api } = useNuxtApp();

  return useAppApiData<MainApplicationStatistics>(
    appKeys.mainApplicationStatistics,
    () => $api("/statistcs/main-application"),
  );
}
