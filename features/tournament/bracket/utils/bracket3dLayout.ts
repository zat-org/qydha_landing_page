export const BRACKET_3D_HALL = {
  spacingX: 6.6,
  spacingZ: 7.4,
  stageHeight: 1.6,
  finalStageHeight: 2.4,
  finalScale: 1.9,
  margin: 2.6,
} as const;

export type Bracket3DPoint = { x: number; y: number; z: number };

export type Bracket3DMatchInput = {
  id: string | number;
  level?: number;
  roundName?: string | null;
  tableName?: string | null;
  state?: string | null;
  startAt?: string | null;
};

export type Bracket3DRound = {
  key: string;
  name: string;
  label: string;
  level: number;
  isFinal: boolean;
  matchIds: string[];
  live: number;
  ended: number;
};

export type Bracket3DNode = Bracket3DPoint & {
  id: string;
  scale: number;
  stage: number;
};

export type Bracket3DStage = {
  index: number;
  level: number;
  label: string;
  isFinal: boolean;
  /** Top surface height. */
  y: number;
  width: number;
  /** Front edge (toward the audience). */
  front: number;
  back: number;
};

export type Bracket3DBounds = {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
};

export type Bracket3DLayout = {
  nodes: Bracket3DNode[];
  stages: Bracket3DStage[];
  bounds: Bracket3DBounds;
};

function levelOf(match: Bracket3DMatchInput) {
  return Number(match.level ?? 1);
}

function levelName(level: number) {
  if (level <= 1) return "النهائي";
  if (level === 2) return "نصف النهائي";
  if (level === 3) return "ربع النهائي";
  return `دور الـ${2 ** level}`;
}

function roundLabel(name: string, level: number, shared: boolean) {
  if (name && !/^\d+$/.test(name)) return name;
  const label = levelName(level);
  return shared && name ? `${label} ${name}` : label;
}

function compareTables(a: Bracket3DMatchInput, b: Bracket3DMatchInput) {
  const left = String(a.tableName ?? "");
  const right = String(b.tableName ?? "");
  return left.localeCompare(right, undefined, { numeric: true });
}

/** Groups matches into rounds, ordered from the first round to the final. */
export function buildBracket3DRounds(matches: Bracket3DMatchInput[]): Bracket3DRound[] {
  const groups = new Map<string, Bracket3DMatchInput[]>();
  for (const match of matches) {
    const name = String(match.roundName ?? "").trim();
    const key = name ? `r:${name}` : `l:${levelOf(match)}`;
    const list = groups.get(key) ?? [];
    list.push(match);
    groups.set(key, list);
  }

  const rounds = [...groups].map(([key, list]) => {
    const starts = list.map((m) => Date.parse(m.startAt ?? "")).filter(Number.isFinite);
    return {
      key,
      name: String(list[0]!.roundName ?? "").trim(),
      level: Math.max(...list.map(levelOf)),
      start: starts.length ? Math.min(...starts) : 0,
      list: [...list].sort(compareTables),
    };
  });
  rounds.sort((a, b) => b.level - a.level || a.start - b.start || a.name.localeCompare(b.name, undefined, { numeric: true }));

  return rounds.map((round, index) => ({
    key: round.key,
    name: round.name,
    label: roundLabel(round.name, round.level, rounds.filter((r) => r.level === round.level).length > 1),
    level: round.level,
    isFinal: index === rounds.length - 1,
    matchIds: round.list.map((m) => String(m.id)),
    live: round.list.filter((m) => m.state === "Running" || m.state === "Paused").length,
    ended: round.list.filter((m) => m.state === "Ended").length,
  }));
}

/**
 * Picks the round to open: the live round, the last round once play is
 * over, or otherwise the earliest round that still has matches to play.
 */
export function defaultBracket3DRound(rounds: Bracket3DRound[], finished = false) {
  if (!rounds.length) return null;
  const last = rounds[rounds.length - 1]!;
  if (finished) return last.key;
  const live = rounds.find((r) => r.live > 0);
  if (live) return live.key;
  const pending = rounds.find((r) => r.ended < r.matchIds.length);
  return (pending ?? last).key;
}

/** Places one round's tables on a single stage inside the hall. */
export function buildBracket3DLayout(round: Bracket3DRound | null | undefined): Bracket3DLayout {
  if (!round || round.matchIds.length === 0) {
    return {
      nodes: [],
      stages: [],
      bounds: { minX: 0, maxX: 0, minY: 0, maxY: 0, minZ: 0, maxZ: 0 },
    };
  }

  const { spacingX, spacingZ, stageHeight, finalStageHeight, finalScale, margin } = BRACKET_3D_HALL;
  const count = round.matchIds.length;
  const isFinal = round.isFinal;
  const scale = isFinal && count <= 2 ? finalScale : 1;
  const stepX = spacingX * scale;
  const stepZ = spacingZ * scale;

  const columns = Math.min(count, Math.max(1, Math.ceil(Math.sqrt(count * 2.2))));
  const rows = Math.ceil(count / columns);
  const pad = isFinal ? margin * 1.8 : margin;

  const width = Math.max(columns * stepX + pad * 2 - stepX * 0.2, isFinal ? 20 : 12);
  const depth = Math.max(rows * stepZ + pad * 2 - stepZ * 0.2, isFinal ? 16 : 10);

  const y = isFinal ? finalStageHeight : stageHeight;
  const nodes = round.matchIds.map((id, i) => {
    const row = Math.floor(i / columns);
    const inRow = Math.min(columns, count - row * columns);
    const col = i % columns;
    return {
      id,
      x: (col - (inRow - 1) / 2) * stepX,
      y,
      z: ((rows - 1) / 2 - row) * stepZ + 0.3 * scale,
      scale,
      stage: 0,
    };
  });

  const stage: Bracket3DStage = {
    index: 0,
    level: round.level,
    label: round.label,
    isFinal,
    y,
    width,
    front: depth / 2,
    back: -depth / 2,
  };

  return {
    nodes,
    stages: [stage],
    bounds: {
      minX: -width / 2,
      maxX: width / 2,
      minY: 0,
      maxY: y + 4 * scale,
      minZ: stage.back,
      maxZ: stage.front,
    },
  };
}

/** Changes only when the visible round or its matches change. */
export function bracket3DSignature(round: Bracket3DRound | null | undefined) {
  if (!round) return "empty";
  return `${round.key}:${round.label}:${round.isFinal}#${round.matchIds.join("|")}`;
}
