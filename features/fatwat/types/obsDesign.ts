export type FatwatObsDesign = {
  title: string;
  barHeight: number;
  fontSize: number;
  titleFontSize: number;
  scrollSpeed: number;
  barBgStart: string;
  barBgEnd: string;
  titleBg: string;
  titleColor: string;
  nameColor: string;
  scoreBg: string;
  scoreColor: string;
  itemGap: number;
  scoreRadius: number;
  /** Force continuous scroll in preview even if names fit. */
  forceScroll: boolean;
};

export const DEFAULT_FATWAT_OBS_DESIGN: FatwatObsDesign = {
  title: "نشرة الفتوات",
  barHeight: 56,
  fontSize: 19,
  titleFontSize: 18,
  scrollSpeed: 55,
  barBgStart: "#0f172a",
  barBgEnd: "#1e293b",
  titleBg: "#b45309",
  titleColor: "#fff7ed",
  nameColor: "#f8fafc",
  scoreBg: "#f59e0b",
  scoreColor: "#1c1917",
  itemGap: 40,
  scoreRadius: 6,
  forceScroll: false,
};

export function normalizeFatwatObsDesign(
  input: Partial<FatwatObsDesign> | null | undefined,
): FatwatObsDesign {
  const d = { ...DEFAULT_FATWAT_OBS_DESIGN, ...(input ?? {}) };
  d.title = String(d.title || DEFAULT_FATWAT_OBS_DESIGN.title).trim() || DEFAULT_FATWAT_OBS_DESIGN.title;
  d.barHeight = clamp(Number(d.barHeight), 36, 120);
  d.fontSize = clamp(Number(d.fontSize), 12, 48);
  d.titleFontSize = clamp(Number(d.titleFontSize), 12, 40);
  d.scrollSpeed = clamp(Number(d.scrollSpeed), 10, 200);
  d.itemGap = clamp(Number(d.itemGap), 8, 80);
  d.scoreRadius = clamp(Number(d.scoreRadius), 0, 20);
  d.forceScroll = Boolean(d.forceScroll);
  d.barBgStart = asColor(d.barBgStart, DEFAULT_FATWAT_OBS_DESIGN.barBgStart);
  d.barBgEnd = asColor(d.barBgEnd, DEFAULT_FATWAT_OBS_DESIGN.barBgEnd);
  d.titleBg = asColor(d.titleBg, DEFAULT_FATWAT_OBS_DESIGN.titleBg);
  d.titleColor = asColor(d.titleColor, DEFAULT_FATWAT_OBS_DESIGN.titleColor);
  d.nameColor = asColor(d.nameColor, DEFAULT_FATWAT_OBS_DESIGN.nameColor);
  d.scoreBg = asColor(d.scoreBg, DEFAULT_FATWAT_OBS_DESIGN.scoreBg);
  d.scoreColor = asColor(d.scoreColor, DEFAULT_FATWAT_OBS_DESIGN.scoreColor);
  return d;
}

function clamp(n: number, min: number, max: number) {
  if (!Number.isFinite(n)) return min;
  return Math.min(max, Math.max(min, Math.round(n)));
}

function asColor(value: unknown, fallback: string) {
  const v = String(value ?? "").trim();
  return /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(v)
    ? v
    : fallback;
}
