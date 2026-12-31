import type {
  DailyStatistics,
  DailyStatisticsParams,
  FinancialStatistics,
  StatisticsRangePreset,
  TournamentRangeStatistics,
  TournamentRangeStatisticsParams,
  UserAgeCounts,
  UserGenderCounts,
  UserStatistics,
} from "~/models/mainApplicationStatistics";
import { useAppQuery } from "~/composables/query/useAppQuery";
import { appKeys } from "~/composables/queryKeys";
import { STATISTICS_REPORTING_TIMEZONE } from "~/utils/statisticsDates";
import type { MaybeRefOrGetter } from "vue";

const OVERVIEW_STATISTICS_PATH = "/statistics/overview";
const FINANCIAL_STATISTICS_PATH = "/statistcs/financial";
const USER_STATISTICS_PATH = "/statistics/users";
const TOURNAMENT_RANGE_STATISTICS_PATH = "/statistics/tournaments";

const STATISTICS_RANGE_PRESETS = new Set<StatisticsRangePreset>([
  "yesterday",
  "last7Days",
  "last30Days",
  "previousMonth",
  "yearToDate",
  "lifeTime",
  "custom",
]);

function toNonNegativeInt(value: unknown): number {
  const n = Number(value);
  return Number.isFinite(n) ? Math.trunc(n) : 0;
}

export function normalizeFinancialStatistics(
  raw: unknown,
): FinancialStatistics {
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

/** @deprecated Prefer `normalizeFinancialStatistics`. */
export const normalizeActivePremiumStatistics = normalizeFinancialStatistics;

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object"
    ? (value as Record<string, unknown>)
    : {};
}

function unwrapStatisticsBody(raw: unknown): Record<string, unknown> {
  const root = asRecord(raw);
  const nested =
    root.data && typeof root.data === "object"
      ? (root.data as Record<string, unknown>)
      : null;
  return nested ?? root;
}

export function normalizeUserStatistics(raw: unknown): UserStatistics {
  const body = unwrapStatisticsBody(raw);
  const age = asRecord(body.ageCounts);
  const gender = asRecord(body.genderCounts);

  // Fall back to the former field names until the revised contract is deployed.
  const ageCounts: UserAgeCounts = {
    age0To12: toNonNegativeInt(age.age0To12 ?? age.age0To11),
    age12To18: toNonNegativeInt(age.age12To18 ?? age.age12To17),
    age18To24: toNonNegativeInt(age.age18To24 ?? age.age18To23),
    age24To30: toNonNegativeInt(age.age24To30 ?? age.age24To29),
    age30To40: toNonNegativeInt(age.age30To40 ?? age.age30To39),
    age40To50: toNonNegativeInt(age.age40To50 ?? age.age40To49),
    age50Plus: toNonNegativeInt(age.age50Plus),
    undetermined: toNonNegativeInt(age.undetermined),
  };

  const genderCounts: UserGenderCounts = {
    male: toNonNegativeInt(gender.male),
    female: toNonNegativeInt(gender.female),
    undetermined: toNonNegativeInt(gender.undetermined),
  };

  return {
    registeredUsers: toNonNegativeInt(body.registeredUsers),
    ageCounts,
    genderCounts,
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
      $api(OVERVIEW_STATISTICS_PATH, {
        query: toValue(params),
      }),
    enabled: options?.enabled,
  });
}

export function useFinancialStatistics(
  params: MaybeRefOrGetter<DailyStatisticsParams>,
  options?: { enabled?: MaybeRefOrGetter<boolean> },
) {
  const { $api } = useNuxtApp();

  return useAppQuery<FinancialStatistics>({
    queryKey: () => appKeys.financialStatistics(toValue(params)),
    queryFn: async () => {
      const response = await $api(FINANCIAL_STATISTICS_PATH, {
        query: toValue(params),
      });
      return normalizeFinancialStatistics(response);
    },
    unwrap: false,
    enabled: options?.enabled,
  });
}

export function useUserStatistics(options?: {
  enabled?: MaybeRefOrGetter<boolean>;
}) {
  const { $api } = useNuxtApp();

  return useAppQuery<UserStatistics>({
    queryKey: appKeys.userStatistics,
    queryFn: async () => {
      const response = await $api(USER_STATISTICS_PATH);
      return normalizeUserStatistics(response);
    },
    unwrap: false,
    enabled: options?.enabled,
  });
}

function pickRaw(
  source: Record<string, unknown>,
  camel: string,
): unknown {
  const pascal = camel.charAt(0).toUpperCase() + camel.slice(1);
  return source[camel] ?? source[pascal];
}

function pickCount(source: Record<string, unknown>, camel: string): number {
  const raw = pickRaw(source, camel);
  if (raw === undefined || raw === null || raw === "") return 0;
  return toNonNegativeInt(raw);
}

function pickString(
  source: Record<string, unknown>,
  camel: string,
  fallback = "",
): string {
  const raw = pickRaw(source, camel);
  return typeof raw === "string" && raw ? raw : fallback;
}

function pickPreset(source: Record<string, unknown>): StatisticsRangePreset {
  const raw = pickRaw(source, "preset");
  if (
    typeof raw === "string" &&
    STATISTICS_RANGE_PRESETS.has(raw as StatisticsRangePreset)
  ) {
    return raw as StatisticsRangePreset;
  }
  return "custom";
}

/**
 * Preserves null for median — never coerces missing/null to 0.
 * Returns a finite number when present and valid; otherwise null.
 */
function pickNullableMedian(
  source: Record<string, unknown>,
): number | null {
  const raw = pickRaw(source, "medianMatchDurationMinutes");
  if (raw === undefined || raw === null || raw === "") return null;
  const n = Number(raw);
  return Number.isFinite(n) ? n : null;
}

export function normalizeTournamentRangeStatistics(
  raw: unknown,
): TournamentRangeStatistics {
  const body = unwrapStatisticsBody(raw);

  return {
    preset: pickPreset(body),
    from: pickString(body, "from"),
    to: pickString(body, "to"),
    timeZone: pickString(body, "timeZone", STATISTICS_REPORTING_TIMEZONE),
    finishedTournamentsCount: pickCount(body, "finishedTournamentsCount"),
    participantTeamsCount: pickCount(body, "participantTeamsCount"),
    withdrawnTeamsBeforeFirstMatchCount: pickCount(
      body,
      "withdrawnTeamsBeforeFirstMatchCount",
    ),
    absentTeamsCount: pickCount(body, "absentTeamsCount"),
    medianMatchDurationMinutes: pickNullableMedian(body),
    openRefereeChatEventsCount: pickCount(body, "openRefereeChatEventsCount"),
  };
}

export function useTournamentRangeStatistics(
  params: MaybeRefOrGetter<TournamentRangeStatisticsParams>,
  options?: { enabled?: MaybeRefOrGetter<boolean> },
) {
  const { $api } = useNuxtApp();

  return useAppQuery<TournamentRangeStatistics>({
    queryKey: () => appKeys.tournamentRangeStatistics(toValue(params)),
    queryFn: async () => {
      const response = await $api(TOURNAMENT_RANGE_STATISTICS_PATH, {
        query: toValue(params),
      });
      return normalizeTournamentRangeStatistics(response);
    },
    unwrap: false,
    enabled: options?.enabled,
  });
}

/** @deprecated Prefer `useDailyStatistics`. */
export const useMainApplicationStatisticsRange = useDailyStatistics;
/** @deprecated Prefer `useFinancialStatistics`. */
export const useActivePremiumStatistics = useFinancialStatistics;
