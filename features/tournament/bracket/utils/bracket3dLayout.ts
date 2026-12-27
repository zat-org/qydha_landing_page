export const BRACKET_3D_HALL = {
  spacingX: 6.6,
  spacingZ: 6.6,
  stageHeight: 2.4,
  finalStageHeight: 3.8,
  finalScale: 1.9,
  maxColumns: 8,
  margin: 2.6,
} as const;

export type Bracket3DPoint = { x: number; y: number; z: number };

export type Bracket3DNodeInput = {
  id: string;
  position?: { x: number; y: number };
  data?: {
    match?: {
      level?: number;
      roundName?: string;
      matchQualifyUsTeamId?: string | null;
      matchQualifyThemTeamId?: string | null;
    };
  };
};

export type Bracket3DEdgeInput = { id: string; source: string; target: string };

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

export type Bracket3DEdge = {
  id: string;
  /** The qualifying match the connector leaves. */
  from: string;
  /** The match the connector enters. */
  to: string;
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
  edges: Bracket3DEdge[];
  bounds: Bracket3DBounds;
};

function levelOf(node: Bracket3DNodeInput) {
  return Number(node.data?.match?.level ?? 1);
}

function qualifiesFrom(node: Bracket3DNodeInput | undefined, otherId: string) {
  const match = node?.data?.match;
  if (!match) return false;
  return [match.matchQualifyUsTeamId, match.matchQualifyThemTeamId].some(
    (id) => id != null && String(id) === otherId,
  );
}

function roundLabel(name: string | undefined, fallback: number) {
  const value = String(name ?? "").trim();
  if (!value) return `المستوى ${fallback}`;
  return /^\d+$/.test(value) ? `الجولة ${value}` : value;
}

/**
 * Arranges matches on stacked stages inside a hall. The earliest round sits
 * on the lowest front stage and each later round climbs one stage higher,
 * ending on the grand final stage.
 */
export function buildBracket3DLayout(
  nodes: Bracket3DNodeInput[],
  edges: Bracket3DEdgeInput[],
): Bracket3DLayout {
  if (nodes.length === 0) {
    return {
      nodes: [],
      stages: [],
      edges: [],
      bounds: { minX: 0, maxX: 0, minY: 0, maxY: 0, minZ: 0, maxZ: 0 },
    };
  }

  const inputById = new Map(nodes.map((n) => [n.id, n]));
  const connectors: Bracket3DEdge[] = [];
  const seenEdges = new Set<string>();
  for (const edge of edges) {
    if (!inputById.has(edge.source) || !inputById.has(edge.target)) continue;
    const reversed =
      qualifiesFrom(inputById.get(edge.source), edge.target) &&
      !qualifiesFrom(inputById.get(edge.target), edge.source);
    const from = reversed ? edge.target : edge.source;
    const to = reversed ? edge.source : edge.target;
    const key = `${from}>${to}`;
    if (seenEdges.has(key)) continue;
    seenEdges.add(key);
    connectors.push({ id: edge.id, from, to });
  }

  // Order tables so qualifying matches line up beneath the match they feed.
  const children = new Map<string, string[]>();
  const hasParent = new Set<string>();
  for (const edge of connectors) {
    const list = children.get(edge.to) ?? [];
    list.push(edge.from);
    children.set(edge.to, list);
    hasParent.add(edge.from);
  }
  const order = new Map<string, number>();
  const visit = (id: string) => {
    if (order.has(id)) return;
    order.set(id, order.size);
    for (const child of children.get(id) ?? []) visit(child);
  };
  const byLevel = [...nodes].sort((a, b) => levelOf(a) - levelOf(b));
  for (const node of byLevel) if (!hasParent.has(node.id)) visit(node.id);
  for (const node of byLevel) visit(node.id);

  const levels = [...new Set(nodes.map(levelOf))].sort((a, b) => b - a);
  const { spacingX, spacingZ, stageHeight, finalStageHeight, finalScale, maxColumns, margin } =
    BRACKET_3D_HALL;

  const placed: Bracket3DNode[] = [];
  const stages: Bracket3DStage[] = [];
  let cursorZ = 0;
  let y = 0;

  levels.forEach((level, index) => {
    const isFinal = index === levels.length - 1;
    const members = nodes
      .filter((n) => levelOf(n) === level)
      .sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));

    const scale = isFinal && members.length <= 2 ? finalScale : 1;
    const stepX = spacingX * scale;
    const stepZ = spacingZ * scale;
    const columns = Math.min(members.length, isFinal ? 4 : maxColumns);
    const rows = Math.ceil(members.length / columns);
    const pad = isFinal ? margin * 1.8 : margin;
    const depth = rows * stepZ + pad * 2 - stepZ * 0.4;
    const width = Math.max(columns * stepX + pad * 2 - stepX * 0.3, isFinal ? 20 : 10);

    y += isFinal ? finalStageHeight : stageHeight;
    const front = cursorZ;
    const back = front - depth;

    members.forEach((node, i) => {
      const row = Math.floor(i / columns);
      const inRow = Math.min(columns, members.length - row * columns);
      const col = i % columns;
      placed.push({
        id: node.id,
        x: (col - (inRow - 1) / 2) * stepX,
        y,
        z: front - pad - stepZ * 0.3 - row * stepZ,
        scale,
        stage: index,
      });
    });

    stages.push({
      index,
      level,
      label: roundLabel(members[0]?.data?.match?.roundName, index + 1),
      isFinal,
      y,
      width,
      front,
      back,
    });
    cursorZ = back;
  });

  // Lower stages always support the stage resting above them.
  for (let i = stages.length - 2; i >= 0; i--) {
    stages[i]!.width = Math.max(stages[i]!.width, stages[i + 1]!.width + 2);
  }

  const shift = -cursorZ / 2;
  for (const stage of stages) {
    stage.front += shift;
    stage.back += shift;
  }
  for (const node of placed) node.z += shift;

  const halfWidth = Math.max(...stages.map((s) => s.width)) / 2;
  return {
    nodes: placed,
    stages,
    edges: connectors,
    bounds: {
      minX: -halfWidth,
      maxX: halfWidth,
      minY: 0,
      maxY: y + 6,
      minZ: stages[stages.length - 1]!.back,
      maxZ: stages[0]!.front,
    },
  };
}

const PATH_LIFT = 0.1;
const PATH_FACE = 0.05;
const TABLE_REACH = 1.75;
const TABLE_CLEARANCE = 2.4;

/**
 * Routes a connector along the stage floors. The path runs in straight
 * segments, uses the aisles between tables and climbs each stage face.
 */
export function buildBracket3DPath(
  layout: Bracket3DLayout,
  edge: Bracket3DEdge,
  lane = 0,
): Bracket3DPoint[] {
  const byId = new Map(layout.nodes.map((n) => [n.id, n]));
  const a = byId.get(edge.from);
  const b = byId.get(edge.to);
  if (!a || !b) return [];

  const reversed = a.stage > b.stage;
  const from = reversed ? b : a;
  const to = reversed ? a : b;
  const offset = ((lane % 3) - 1) * 0.22;

  const nodesOn = (index: number) => layout.nodes.filter((n) => n.stage === index);
  const floor = (index: number) => layout.stages[index]!.y + PATH_LIFT;
  const points: Bracket3DPoint[] = [];
  const push = (x: number, y: number, z: number) => {
    const last = points[points.length - 1];
    if (last && Math.abs(last.x - x) < 1e-4 && Math.abs(last.y - y) < 1e-4 && Math.abs(last.z - z) < 1e-4) return;
    points.push({ x, y, z });
  };

  const blocked = (index: number, x: number, zFront: number, zBack: number) =>
    nodesOn(index).some(
      (n) =>
        n.z - TABLE_CLEARANCE * n.scale < zFront &&
        n.z + TABLE_CLEARANCE * n.scale > zBack &&
        Math.abs(n.x - x) < TABLE_CLEARANCE * n.scale,
    );

  const aisle = (index: number, preferred: number, zFront: number, zBack: number) => {
    const stage = layout.stages[index]!;
    const limit = stage.width / 2 - 0.5;
    const candidates = [preferred];
    for (const n of nodesOn(index)) {
      const half = (BRACKET_3D_HALL.spacingX * n.scale) / 2;
      candidates.push(n.x - half, n.x + half);
    }
    candidates.push(-limit, limit);
    const clear = candidates
      .filter((x) => Math.abs(x) <= limit && !blocked(index, x, zFront, zBack))
      .sort((p, q) => Math.abs(p - preferred) - Math.abs(q - preferred));
    return (clear[0] ?? Math.sign(preferred || 1) * limit) + offset;
  };

  /** Moves along one floor from (x0, z0) back to (x1, z1), avoiding tables. */
  const travel = (index: number, x0: number, z0: number, x1: number, z1: number) => {
    const y = floor(index);
    if (!blocked(index, x0, z0, z1) && !blocked(index, x1, z0, z1) && Math.abs(x0 - x1) < 1e-4) {
      push(x1, y, z1);
      return;
    }
    const mid = aisle(index, x1, z0, z1);
    push(mid, y, z0);
    push(mid, y, z1);
    push(x1, y, z1);
  };

  const startZ = from.z - TABLE_REACH * from.scale;
  const endReach = layout.stages[to.stage]!.isFinal ? 3.2 : TABLE_REACH;
  const endZ = to.z + endReach * to.scale;

  if (from.stage === to.stage) {
    const y = floor(from.stage);
    const gap = (BRACKET_3D_HALL.spacingZ * from.scale) / 2;
    const laneZ = from.z + (to.z < from.z ? -gap : gap) + offset;
    const exitZ = from.z + (to.z < from.z ? -1 : 1) * TABLE_REACH * from.scale;
    const entryZ = to.z + (to.z < from.z ? 1 : -1) * TABLE_REACH * to.scale;
    push(from.x, y, exitZ);
    push(from.x, y, laneZ);
    push(to.x, y, laneZ);
    push(to.x, y, entryZ);
    return points;
  }

  const source = layout.stages[from.stage]!;
  const target = layout.stages[to.stage]!;
  const backLane = source.back + 0.9 + offset;
  const frontLane = target.front - 0.9 + offset;

  // Leave the source table and reach the back of its stage.
  push(from.x, floor(from.stage), startZ);
  const exitLane = Math.max(backLane, from.z - (BRACKET_3D_HALL.spacingZ * from.scale) / 2 + offset);
  push(from.x, floor(from.stage), exitLane);
  if (exitLane > backLane + 1e-4) {
    const x = blocked(from.stage, from.x, exitLane, backLane)
      ? aisle(from.stage, from.x, exitLane, backLane)
      : from.x;
    push(x, floor(from.stage), exitLane);
    push(x, floor(from.stage), backLane);
  }

  const side = Math.sign(from.x - to.x) || Math.sign(from.x) || 1;
  const entryX = to.x + side * (0.4 * to.scale + Math.abs(offset));

  // Climb each stage face in line with the target table.
  for (let i = from.stage + 1; i <= to.stage; i++) {
    const stage = layout.stages[i]!;
    const limit = Math.max(stage.width / 2 - 2.5, 0);
    const climbX = Math.max(-limit, Math.min(limit, entryX));

    const below = floor(i - 1);
    const above = floor(i);
    const face = stage.front + PATH_FACE;
    const current = points[points.length - 1]!;
    push(climbX, below, current.z);
    push(climbX, below, face);
    push(climbX, above, face);
    push(climbX, above, stage.front - 0.9 + offset);

    if (i < to.stage) {
      const nextBack = stage.back + 0.9 + offset;
      travel(i, climbX, stage.front - 0.9 + offset, climbX, nextBack);
    }
  }

  // Cross the target stage to the front of the target table.
  const top = floor(to.stage);
  const current = points[points.length - 1]!;
  const entryLane = Math.min(frontLane, to.z + (BRACKET_3D_HALL.spacingZ * to.scale) / 2 + offset);
  if (entryLane < frontLane - 1e-4 && blocked(to.stage, entryX, frontLane, entryLane)) {
    travel(to.stage, current.x, frontLane, entryX, entryLane);
  } else {
    push(entryX, top, frontLane);
  }
  push(entryX, top, endZ);

  return reversed ? points.reverse() : points;
}

/** Changes only when the set of matches or connections changes. */
export function bracket3DSignature(
  nodes: Bracket3DNodeInput[],
  edges: Bracket3DEdgeInput[],
) {
  const nodePart = nodes
    .map((n) => `${n.id}@${levelOf(n)}:${n.data?.match?.roundName ?? ""}`)
    .join("|");
  const edgePart = edges.map((e) => e.id).join("|");
  return `${nodePart}#${edgePart}`;
}
