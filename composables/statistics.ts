import type {
  DailyStatistics,
  DailyStatisticsParams,
} from "~/models/mainApplicationStatistics";
import { useAppQuery } from "~/composables/query/useAppQuery";
import { appKeys } from "~/composables/queryKeys";
import type { MaybeRefOrGetter } from "vue";

export function useDailyStatistics(
  params: MaybeRefOrGetter<DailyStatisticsParams>,
  options?: { enabled?: MaybeRefOrGetter<boolean> },
) {
  const { $api } = useNuxtApp();

  return useAppQuery<DailyStatistics>({
    queryKey: () => appKeys.dailyStatistics(toValue(params)),
    queryFn: () =>
      $api("/statistcs/range", {
        query: toValue(params),
      }),
    enabled: options?.enabled,
  });
}

/** @deprecated Prefer `useDailyStatistics`. */
export const useMainApplicationStatisticsRange = useDailyStatistics;
