import { test } from "node:test";
import assert from "node:assert/strict";
import {
  bracket3DSignature,
  buildBracket3DLayout,
  buildBracket3DRounds,
  defaultBracket3DRound,
} from "../features/tournament/bracket/utils/bracket3dLayout.ts";

const match = (id, level, state = "Created", extra = {}) => ({
  id,
  level,
  state,
  roundName: String(4 - level),
  ...extra,
});

test("orders rounds from the first to the final", () => {
  const rounds = buildBracket3DRounds([
    match("f", 1),
    match("b", 3, "Created", { tableName: "10" }),
    match("s", 2),
    match("a", 3, "Created", { tableName: "2" }),
  ]);
  assert.deepEqual(rounds.map((r) => r.label), ["الجولة 1", "الجولة 2", "الجولة 3"]);
  assert.deepEqual(rounds[0].matchIds, ["a", "b"]);
  assert.ok(rounds[2].isFinal && !rounds[0].isFinal);
});

test("opens the live, first or last round by default", () => {
  const pick = (states, finished) =>
    defaultBracket3DRound(
      buildBracket3DRounds(states.map((state, i) => match(`m${i}`, 3 - i, state))),
      finished,
    );
  assert.equal(pick(["Created", "Created", "Created"]), "r:1");
  assert.equal(pick(["Ended", "Running", "Created"]), "r:2");
  assert.equal(pick(["Ended", "Paused", "Created"]), "r:2");
  assert.equal(pick(["Ended", "Created", "Created"]), "r:2");
  assert.equal(pick(["Ended", "Ended", "Ended"]), "r:3");
  assert.equal(pick(["Ended", "Created", "Created"], true), "r:3");
  assert.equal(defaultBracket3DRound([]), null);
});

test("keeps every table of the round inside its stage", () => {
  const matches = Array.from({ length: 20 }, (_, i) => match(`m${i}`, 2));
  const [round] = buildBracket3DRounds([...matches, match("f", 1)]);
  for (const shape of ["wide", "square"]) {
    const layout = buildBracket3DLayout(round, shape);
    const [stage] = layout.stages;
    assert.equal(layout.nodes.length, 20);
    for (const n of layout.nodes) {
      assert.ok(Math.abs(n.x) < stage.width / 2);
      assert.ok(n.z < stage.front && n.z > stage.back);
    }
  }
  const [wide] = buildBracket3DLayout(round, "wide").stages;
  const [square] = buildBracket3DLayout(round, "square").stages;
  assert.ok(wide.width > wide.front - wide.back);
  assert.equal(square.width, square.front - square.back);
});

test("enlarges the final table", () => {
  const rounds = buildBracket3DRounds([match("s", 2), match("f", 1)]);
  assert.equal(buildBracket3DLayout(rounds[0]).nodes[0].scale, 1);
  assert.ok(buildBracket3DLayout(rounds[1]).nodes[0].scale > 1);
});

test("handles an empty bracket and keeps a stable signature", () => {
  assert.deepEqual(buildBracket3DLayout(null).nodes, []);
  const before = buildBracket3DRounds([match("a", 1)])[0];
  const after = buildBracket3DRounds([match("a", 1, "Running")])[0];
  assert.equal(bracket3DSignature(before, "wide"), bracket3DSignature(after, "wide"));
});
