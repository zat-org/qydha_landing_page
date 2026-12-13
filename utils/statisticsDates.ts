/** GA4 / daily-stats reporting timezone (UTC+03:00, Saudi). */
export const STATISTICS_REPORTING_TIMEZONE = "Etc/GMT-3";

/** Display timezone for timestamps (same offset as Etc/GMT-3). */
export const STATISTICS_DISPLAY_TIMEZONE = "Asia/Riyadh";

export const STATISTICS_COVERAGE_START = "2023-11-08";

/** Calendar YYYY-MM-DD in the reporting timezone. */
export function formatReportingYmd(date: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: STATISTICS_DISPLAY_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

/** Shift a YYYY-MM-DD calendar date by `delta` days (pure calendar math). */
export function addCalendarDays(ymd: string, delta: number): string {
  const [y, m, d] = ymd.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + delta));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(dt.getUTCDate()).padStart(2, "0");
  return `${yy}-${mm}-${dd}`;
}

export function todayReportingYmd(): string {
  return formatReportingYmd(new Date());
}

export function yesterdayReportingYmd(): string {
  return addCalendarDays(todayReportingYmd(), -1);
}

export function isReportingJanuaryFirst(): boolean {
  return todayReportingYmd().slice(5) === "01-01";
}

/** Local Date at noon for a YYYY-MM-DD (avoids DST edge cases in the picker). */
export function ymdToLocalDate(ymd: string): Date {
  const [y, m, d] = ymd.split("-").map(Number);
  return new Date(y, m - 1, d, 12, 0, 0, 0);
}

/** YYYY-MM-DD from a picker Date using the browser's local calendar day. */
export function localDateToYmd(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function clampYmd(
  ymd: string,
  minYmd: string,
  maxYmd: string,
): string {
  if (ymd < minYmd) return minYmd;
  if (ymd > maxYmd) return maxYmd;
  return ymd;
}

export function formatYmdDisplay(ymd: string): string {
  const date = ymdToLocalDate(ymd);
  if (Number.isNaN(date.getTime())) return ymd;
  return date.toLocaleDateString("ar-EG", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}
