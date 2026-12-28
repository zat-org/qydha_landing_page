export type VetoObsDesign = {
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
  accentColor: string;
  itemGap: number;
  scoreRadius: number;
  /** Horizontal spread of rising names, in vw from screen center. */
  riseSpread: number;
  /** Delay between rising names, in milliseconds. */
  riseDelay: number;
  /** How long a name takes to rise and fade, in milliseconds. */
  riseDuration: number;
  /** Force continuous scroll in preview even if names fit. */
  forceScroll: boolean;
  /**
   * When true, OBS only shows names with score >= scoreLimit.
   * When false, every visible score (including negatives) appears.
   */
  scoreLimitEnabled: boolean;
  /** Minimum score on the OBS bar when scoreLimitEnabled is true. */
  scoreLimit: number;
  /** OBS: play a sound per change, or one up / one down per burst. */
  soundMode: "each" | "batch";
};

export const DEFAULT_VETO_OBS_DESIGN: VetoObsDesign = {
  title: "نشرة الفيتو",
  barHeight: 96,
  fontSize: 26,
  titleFontSize: 30,
  scrollSpeed: 55,
  barBgStart: "#0C0D10",
  barBgEnd: "#1A1B20",
  titleBg: "#121318",
  titleColor: "#F9F9FA",
  nameColor: "#F9F9FA",
  scoreBg: "#0A0A0A",
  scoreColor: "#F9F9FA",
  accentColor: "#FF2938",
  itemGap: 0,
  scoreRadius: 999,
  riseSpread: 42,
  riseDelay: 160,
  riseDuration: 4200,
  forceScroll: false,
  scoreLimitEnabled: true,
  scoreLimit: 1,
  soundMode: "each",
};

/** Legacy default title before the veto rename. */
const LEGACY_TITLE = "نشرة الفتوات";

/** Old amber fatwat defaults — upgrade in place to the veto look. */
const LEGACY_AMBER = {
  barBgStart: "#0f172a",
  barBgEnd: "#1e293b",
  titleBg: "#b45309",
  titleColor: "#fff7ed",
  nameColor: "#f8fafc",
  scoreBg: "#f59e0b",
  scoreColor: "#1c1917",
} as const;

export function normalizeVetoObsDesign(
  input: Partial<VetoObsDesign> | null | undefined,
): VetoObsDesign {
  const raw = { ...(input ?? {}) } as Partial<VetoObsDesign>;
  const amberPalette =
    String(raw.titleBg ?? "").toLowerCase() === LEGACY_AMBER.titleBg &&
    String(raw.scoreBg ?? "").toLowerCase() === LEGACY_AMBER.scoreBg;

  const d: VetoObsDesign = {
    ...DEFAULT_VETO_OBS_DESIGN,
    ...raw,
    ...(amberPalette
      ? {
          barBgStart: DEFAULT_VETO_OBS_DESIGN.barBgStart,
          barBgEnd: DEFAULT_VETO_OBS_DESIGN.barBgEnd,
          titleBg: DEFAULT_VETO_OBS_DESIGN.titleBg,
          titleColor: DEFAULT_VETO_OBS_DESIGN.titleColor,
          nameColor: DEFAULT_VETO_OBS_DESIGN.nameColor,
          scoreBg: DEFAULT_VETO_OBS_DESIGN.scoreBg,
          scoreColor: DEFAULT_VETO_OBS_DESIGN.scoreColor,
          accentColor: DEFAULT_VETO_OBS_DESIGN.accentColor,
          scoreRadius: DEFAULT_VETO_OBS_DESIGN.scoreRadius,
        }
      : {}),
  };
  let title = String(d.title || DEFAULT_VETO_OBS_DESIGN.title).trim();
  if (!title || title === LEGACY_TITLE) {
    title = DEFAULT_VETO_OBS_DESIGN.title;
  }
  d.title = title;
  d.barHeight = clamp(Number(d.barHeight), 48, 140);
  d.fontSize = clamp(Number(d.fontSize), 12, 48);
  d.titleFontSize = clamp(Number(d.titleFontSize), 12, 40);
  d.scrollSpeed = clamp(Number(d.scrollSpeed), 10, 200);
  d.itemGap = clamp(Number(d.itemGap), 0, 80);
  d.scoreRadius = clamp(Number(d.scoreRadius), 0, 999);
  d.riseSpread = clamp(Number(d.riseSpread), 0, 80);
  d.riseDelay = clamp(Number(d.riseDelay), 0, 800);
  d.riseDuration = clamp(Number(d.riseDuration), 1200, 6000);
  d.forceScroll = Boolean(d.forceScroll);
  // Migrate legacy showZeroScores → score limit (false = min 1, true = min 0).
  if (
    typeof raw.scoreLimitEnabled === "boolean" ||
    typeof raw.scoreLimit === "number"
  ) {
    d.scoreLimitEnabled =
      typeof raw.scoreLimitEnabled === "boolean"
        ? raw.scoreLimitEnabled
        : DEFAULT_VETO_OBS_DESIGN.scoreLimitEnabled;
    d.scoreLimit = Number.isFinite(Number(raw.scoreLimit))
      ? Math.trunc(Number(raw.scoreLimit))
      : DEFAULT_VETO_OBS_DESIGN.scoreLimit;
  } else if (typeof (raw as { showZeroScores?: unknown }).showZeroScores === "boolean") {
    d.scoreLimitEnabled = true;
    d.scoreLimit =
      (raw as { showZeroScores?: boolean }).showZeroScores === true ? 0 : 1;
  } else {
    d.scoreLimitEnabled = DEFAULT_VETO_OBS_DESIGN.scoreLimitEnabled;
    d.scoreLimit = DEFAULT_VETO_OBS_DESIGN.scoreLimit;
  }
  d.soundMode = raw.soundMode === "batch" ? "batch" : "each";
  d.barBgStart = asColor(d.barBgStart, DEFAULT_VETO_OBS_DESIGN.barBgStart);
  d.barBgEnd = asColor(d.barBgEnd, DEFAULT_VETO_OBS_DESIGN.barBgEnd);
  d.titleBg = asColor(d.titleBg, DEFAULT_VETO_OBS_DESIGN.titleBg);
  d.titleColor = asColor(d.titleColor, DEFAULT_VETO_OBS_DESIGN.titleColor);
  d.nameColor = asColor(d.nameColor, DEFAULT_VETO_OBS_DESIGN.nameColor);
  d.scoreBg = asColor(d.scoreBg, DEFAULT_VETO_OBS_DESIGN.scoreBg);
  d.scoreColor = asColor(d.scoreColor, DEFAULT_VETO_OBS_DESIGN.scoreColor);
  d.accentColor = asColor(
    (d as { accentColor?: unknown }).accentColor,
    DEFAULT_VETO_OBS_DESIGN.accentColor,
  );
  // Prior gaming red → ZAT accent
  if (d.accentColor.toLowerCase() === "#e10600") {
    d.accentColor = DEFAULT_VETO_OBS_DESIGN.accentColor;
  }
  // The flat SVG bar ignored this colour; a light start would wash out the 3D bar.
  if (
    d.barBgStart.toLowerCase() === "#ededed" &&
    d.barBgEnd.toLowerCase() === DEFAULT_VETO_OBS_DESIGN.barBgEnd.toLowerCase()
  ) {
    d.barBgStart = DEFAULT_VETO_OBS_DESIGN.barBgStart;
  }
  if (
    d.barBgStart.toLowerCase() === "#000000" &&
    d.barBgEnd.toLowerCase() === "#000000"
  ) {
    d.barBgStart = DEFAULT_VETO_OBS_DESIGN.barBgStart;
    d.barBgEnd = DEFAULT_VETO_OBS_DESIGN.barBgEnd;
  }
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
