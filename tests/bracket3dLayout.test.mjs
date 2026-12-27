import { test } from "node:test";
import assert from "node:assert/strict";
import {
  BRACKET_3D_HALL,
  bracket3DSignature,
  buildBracket3DLayout,
  buildBracket3DPath,
} from "../features/tournament/bracket/utils/bracket3dLayout.ts";

const node = (id, level, extra = {}) => ({
  id,
  data: { match: { level, ...extra } },
});

test("climbs one stage per round up to the final", () => {
  const layout = buildBracket3DLayout(
    [node("f", 1), node("s", 2), node("q", 3)],
    [],
  );
  const [q, s, f] = layout.stages;
  assert.equal(q.level, 3);
  assert.ok(s.y > q.y && f.y > s.y);
  assert.equal(s.front, q.back);
  assert.ok(f.isFinal && !s.isFinal);
  assert.ok(q.width > s.width && s.width > f.width);
  const final = layout.nodes.find((n) => n.id === "f");
  assert.equal(final.y, f.y);
  assert.ok(final.scale > 1);
});

test("keeps every table inside its stage and wraps wide rounds", () => {
  const count = BRACKET_3D_HALL.maxColumns + 3;
  const nodes = Array.from({ length: count }, (_, i) => node(`m${i}`, 2));
  const layout = buildBracket3DLayout([...nodes, node("f", 1)], []);
  for (const n of layout.nodes) {
    const stage = layout.stages[n.stage];
    assert.ok(Math.abs(n.x) < stage.width / 2);
    assert.ok(n.z < stage.front && n.z > stage.back);
  }
  const rows = new Set(layout.nodes.filter((n) => n.stage === 0).map((n) => n.z));
  assert.equal(rows.size, 2);
});

test("orients connectors from the qualifying match on both sides", () => {
  const nodes = [
    node("left", 2),
    node("final", 1, { matchQualifyThemTeamId: "left", matchQualifyUsTeamId: "right" }),
    node("right", 2),
  ];
  const layout = buildBracket3DLayout(nodes, [
    { id: "1", source: "left", target: "final" },
    { id: "2", source: "final", target: "right" },
    { id: "3", source: "missing", target: "final" },
  ]);
  assert.equal(layout.edges.length, 2);
  assert.deepEqual(layout.edges.map((e) => [e.from, e.to]), [
    ["left", "final"],
    ["right", "final"],
  ]);
});

test("routes connectors along the floors and up each stage face", () => {
  const count = BRACKET_3D_HALL.maxColumns + 3;
  const lower = Array.from({ length: count }, (_, i) => node(`m${i}`, 3));
  const nodes = [...lower, node("s", 2), node("f", 1)];
  const edges = [
    ...lower.map((n) => ({ id: n.id, source: n.id, target: "s" })),
    { id: "skip", source: "m0", target: "f" },
  ];
  const layout = buildBracket3DLayout(nodes, edges);
  layout.edges.forEach((edge, i) => {
    const path = buildBracket3DPath(layout, edge, i);
    assert.ok(path.length > 2);
    for (let k = 1; k < path.length; k++) {
      const p = path[k - 1];
      const q = path[k];
      const axes = ["x", "y", "z"].filter((axis) => Math.abs(p[axis] - q[axis]) > 1e-4);
      assert.equal(axes.length, 1);
      if (axes[0] === "y") {
        assert.ok(layout.stages.some((s) => Math.abs(s.front - p.z) < 0.1));
      } else {
        assert.ok(layout.stages.some((s) => Math.abs(s.y - p.y) < 0.2));
      }
    }
  });
});

test("handles an empty bracket and keeps a stable signature", () => {
  assert.deepEqual(buildBracket3DLayout([], []).nodes, []);
  const before = [node("a", 1, { state: "Created" })];
  const after = [node("a", 1, { state: "Running" })];
  assert.equal(bracket3DSignature(before, []), bracket3DSignature(after, []));
});
