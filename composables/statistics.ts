import type {
  ActivePremiumStatistics,
  DailyStatistics,
  DailyStatisticsParams,
} from "~/models/mainApplicationStatistics";
import { useAppQuery } from "~/composables/query/useAppQuery";
import { appKeys } from "~/composables/queryKeys";
import type { MaybeRefOrGetter } from "vue";

function toNonNegativeInt(value: unknown): number {
  const n = Number(value);
  return Number.isFinite(n) ? Math.trunc(n) : 0;
}

export function normalizeActivePremiumStatistics(
  raw: unknown,
): ActivePremiumStatistics {
  const root =
    raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const nested =
    root.data && typeof root.data === "object"
      ? (root.data as Record<string, unknown>)
      : null;
  const body = nested ?? root;

  return {
    all: toNonNegativeInt(body.all),
    purchase: toNonNegativeInt(body.purchase),
    promoCode: toNonNegativeInt(body.promoCode),
    influencerCode: toNonNegativeInt(body.influencerCode),
    cardCode: toNonNegativeInt(body.cardCode),
  };
}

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

export function useActivePremiumStatistics(options?: {
  enabled?: MaybeRefOrGetter<boolean>;
}) {
  const { $api } = useNuxtApp();

  return useAppQuery<ActivePremiumStatistics>({
    queryKey: appKeys.activePremiumStatistics,
    queryFn: async () => {
      const response = await $api("/statistcs/premium/active");
      return normalizeActivePremiumStatistics(response);
    },
    unwrap: false,
    enabled: options?.enabled,
  });
}

/** @deprecated Prefer `useDailyStatistics`. */
export const useMainApplicationStatisticsRange = useDailyStatistics;
