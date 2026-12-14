/** Named presets for `GET /statistcs/range`. */
export type StatisticsRangePreset =
  | "yesterday"
  | "last7Days"
  | "last30Days"
  | "previousMonth"
  | "yearToDate"
  | "lifeTime"
  | "custom";

/** Response from `GET /statistcs/range`. */
export type DailyStatistics = {
  preset: StatisticsRangePreset;
  from: string;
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
   */
  uniqueActiveUsers: number;
  /** UTC timestamp of the completed daily refresh for the requested rows. */
  dailyStatisticsUpdatedAt: string;
};

/** Either a named preset or an explicit inclusive reporting-TZ date window — never both. */
export type DailyStatisticsParams =
  | { preset: Exclude<StatisticsRangePreset, "custom"> }
  | { from: string; to: string };

/** @deprecated Prefer `DailyStatistics`. */
export type MainApplicationStatisticsRange = DailyStatistics;
/** @deprecated Prefer `DailyStatisticsParams`. */
export type MainApplicationStatisticsRangeParams = DailyStatisticsParams;

export {
  STATISTICS_COVERAGE_START,
  STATISTICS_REPORTING_TIMEZONE,
  STATISTICS_DISPLAY_TIMEZONE,
} from "~/utils/statisticsDates";
