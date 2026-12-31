/** Named presets for `GET /statistics/overview` and `GET /statistcs/financial`. */
export type StatisticsRangePreset =
  | "yesterday"
  | "last7Days"
  | "last30Days"
  | "previousMonth"
  | "yearToDate"
  | "lifeTime"
  | "custom";

/**
 * Response from `GET /statistics/overview`.
 * Rolling presets are anchored to the latest calculated day — always display
 * the returned `from`/`to` instead of deriving dates from "today".
 */
export type DailyStatistics = {
  preset: StatisticsRangePreset;
  /** Inclusive start date (YYYY-MM-DD) in the reporting timezone. */
  from: string;
  /** Inclusive end date (YYYY-MM-DD) in the reporting timezone. */
  to: string;
  /** Reporting timezone for day boundaries; typically `Etc/GMT-3`. */
  timeZone: string;
  /** Accounts created within the range that currently hold the User role. */
  registeredUsers: number;
  /** GA4 `first_open` events in range (install proxy, not store reports). */
  iosDownloads: number;
  androidDownloads: number;
  totalDownloads: number;
  /** Games with `ended_at` in range that are currently `Ended`. */
  finishedBalootGames: number;
  finishedHandGames: number;
  totalFinishedGames: number;
  /** Games with `created_at` in range. */
  totalBalootGames: number;
  totalHandGames: number;
  totalGames: number;
  /**
   * Distinct GA4 `activeUsers` for the entire resolved period (one combined
   * iOS/Android filter, no date dimension). Not realtime, not limited to
   * registered backend users, and not a sum of daily active-user counts.
   * Fetched fresh on every successful range request after daily rows exist.
   */
  uniqueActiveUsers: number;
  /**
   * Total recorded merch screen views in the range, including repeat visits
   * by the same person. Dates before `2026-12-01` contribute zero.
   * Absent on API deployments that predate this field.
   */
  merchScreenVisits?: number;
  /**
   * Oldest `daily_statistics` update timestamp among the selected rows
   * (UTC). Not the GA4 request time.
   */
  dailyStatisticsUpdatedAt: string;
};

/** Either a named preset or an explicit inclusive reporting-TZ date window — never both. */
export type DailyStatisticsParams =
  | { preset: Exclude<StatisticsRangePreset, "custom"> }
  | { from: string; to: string };

/**
 * Response from `GET /statistics/tournaments`.
 * Range metadata is independent of overview/financial daily-statistics dates —
 * always display the returned `from`/`to`/`preset`.
 * Tournaments qualify by Finished state and latest scheduled place end date
 * in Saudi time (`Etc/GMT-3`).
 */
export type TournamentRangeStatistics = {
  preset: StatisticsRangePreset;
  /** Inclusive start date (YYYY-MM-DD) in the reporting timezone. */
  from: string;
  /** Inclusive end date (YYYY-MM-DD) in the reporting timezone. */
  to: string;
  /** Reporting timezone for day boundaries; typically `Etc/GMT-3`. */
  timeZone: string;
  /** Finished tournaments whose scheduled end date falls in the range. */
  finishedTournamentsCount: number;
  /** Teams registered in the selected tournaments. */
  participantTeamsCount: number;
  withdrawnTeamsBeforeFirstMatchCount: number;
  absentTeamsCount: number;
  /**
   * Median across qualifying matches from all selected tournaments,
   * excluding withdrawn matches. Null when there are no qualifying matches.
   * Never treat as 0.
   */
  medianMatchDurationMinutes: number | null;
  openRefereeChatEventsCount: number;
};

/** Same query shape as overview/financial: a named preset or a complete custom range. */
export type TournamentRangeStatisticsParams = DailyStatisticsParams;

/**
 * Counts from `GET /statistcs/financial`.
 * Distinct users with premium active at any time in the selected range.
 * Source counts can overlap when a user qualifies through multiple grant
 * sources — never sum them to derive `all`.
 * The payload has no range metadata; keep the selected filter in dashboard state.
 */
export type FinancialStatistics = {
  /** Distinct users with premium active at any time in the selected range. */
  all: number;
  /** Distinct users qualifying through a purchase grant in the range. */
  purchase: number;
  /** Distinct users qualifying through a promo code grant in the range. */
  promoCode: number;
  /** Distinct users qualifying through an influencer code grant in the range. */
  influencerCode: number;
  /** Distinct users qualifying through a card code grant in the range. */
  cardCode: number;
};

/**
 * Snapshot from `GET /statistics/users`.
 * Current registered-user counts grouped by completed years and gender.
 * Independent of overview/financial date filters. No timestamp is returned.
 */
/**
 * Completed years as of today in Saudi time (UTC+03:00).
 * Each range includes its lower bound and excludes its upper bound.
 */
export type UserAgeCounts = {
  age0To12: number;
  age12To18: number;
  age18To24: number;
  age24To30: number;
  age30To40: number;
  age40To50: number;
  /** Age 50 and above. */
  age50Plus: number;
  /** Users with no birth date. */
  undetermined: number;
};

export type UserGenderCounts = {
  male: number;
  female: number;
  /** Users with no recorded gender. */
  undetermined: number;
};

export type UserStatistics = {
  /** All currently registered users. */
  registeredUsers: number;
  ageCounts: UserAgeCounts;
  genderCounts: UserGenderCounts;
};

/** @deprecated Prefer `FinancialStatistics`. */
export type ActivePremiumStatistics = FinancialStatistics;
/** @deprecated Prefer `DailyStatistics`. */
export type MainApplicationStatisticsRange = DailyStatistics;
/** @deprecated Prefer `DailyStatisticsParams`. */
export type MainApplicationStatisticsRangeParams = DailyStatisticsParams;

export {
  STATISTICS_COVERAGE_START,
  STATISTICS_REPORTING_TIMEZONE,
  STATISTICS_DISPLAY_TIMEZONE,
} from "~/utils/statisticsDates";
