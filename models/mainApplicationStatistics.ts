/** Named presets for `GET /statistcs/range`. */
export type StatisticsRangePreset =
  | "yesterday"
  | "last7Days"
  | "last30Days"
  | "previousMonth"
  | "yearToDate"
  | "lifeTime"
  | "custom";

/**
 * Response from `GET /statistcs/range`.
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
 * Live snapshot from `GET /statistcs/premium/active`.
 * Source counts can overlap when a user has remaining time from multiple
 * sources — never sum them to derive `all`.
 */
export type ActivePremiumStatistics = {
  /** Distinct users whose stored premium expiration is active at snapshot time. */
  all: number;
  /** Active users with remaining credited time from a non-refunded purchase. */
  purchase: number;
  /** Active users with remaining credited time from a used promo code. */
  promoCode: number;
  /** Active users with remaining credited time from a used influencer code. */
  influencerCode: number;
  /** Active users with remaining credited time from a used card code. */
  cardCode: number;
};

/** @deprecated Prefer `DailyStatistics`. */
export type MainApplicationStatisticsRange = DailyStatistics;
/** @deprecated Prefer `DailyStatisticsParams`. */
export type MainApplicationStatisticsRangeParams = DailyStatisticsParams;

export {
  STATISTICS_COVERAGE_START,
  STATISTICS_REPORTING_TIMEZONE,
  STATISTICS_DISPLAY_TIMEZONE,
} from "~/utils/statisticsDates";
