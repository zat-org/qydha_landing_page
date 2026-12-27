import {
  BoxGeometry,
  CapsuleGeometry,
  CylinderGeometry,
  Euler,
  Matrix4,
  Quaternion,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from "three";
import type { BufferGeometry } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

type Part = {
  geo: BufferGeometry;
  at: [number, number, number];
  size?: [number, number, number];
  rot?: [number, number, number];
};

function merge(parts: Part[]) {
  const matrix = new Matrix4();
  const baked = parts.map(({ geo, at, size = [1, 1, 1], rot = [0, 0, 0] }) => {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    geo.dispose();
    matrix.compose(
      new Vector3(...at),
      new Quaternion().setFromEuler(new Euler(rot[0], rot[1], rot[2], "YXZ")),
      new Vector3(...size),
    );
    g.applyMatrix4(matrix);
    return g;
  });
  const merged = mergeGeometries(baked)!;
  for (const g of baked) g.dispose();
  return merged;
}

const box = (w: number, h: number, d: number, at: Part["at"], rot?: Part["rot"]): Part => ({
  geo: new BoxGeometry(w, h, d),
  at,
  rot,
});
const cyl = (top: number, bottom: number, h: number, at: Part["at"], rot?: Part["rot"], seg = 12): Part => ({
  geo: new CylinderGeometry(top, bottom, h, seg),
  at,
  rot,
});
const ball = (r: number, at: Part["at"], size?: Part["size"]): Part => ({
  geo: new SphereGeometry(r, 14, 10),
  at,
  size,
});
const capsule = (r: number, len: number, at: Part["at"], rot?: Part["rot"]): Part => ({
  geo: new CapsuleGeometry(r, len, 4, 10),
  at,
  rot,
});

const corners = (d: number) => [
  [-d, -d],
  [d, -d],
  [-d, d],
  [d, d],
] as const;

export function createTableModels() {
  const frame = merge([
    box(1.8, 0.1, 1.8, [0, 0.85, 0]),
    box(1.6, 0.14, 1.6, [0, 0.73, 0]),
    ...corners(0.7).flatMap(([x, z]) => [
      cyl(0.07, 0.045, 0.7, [x, 0.35, z]),
      ball(0.08, [x, 0.45, z]),
      cyl(0.07, 0.08, 0.06, [x, 0.03, z]),
    ]),
  ]);

  const rim = merge([
    box(1.84, 0.07, 0.12, [0, 0.93, 0.86]),
    box(1.84, 0.07, 0.12, [0, 0.93, -0.86]),
    box(0.12, 0.07, 1.84, [0.86, 0.93, 0]),
    box(0.12, 0.07, 1.84, [-0.86, 0.93, 0]),
  ]);

  const inlay = merge([
    box(1.86, 0.025, 1.86, [0, 0.8, 0]),
    ...corners(0.7).map(([x, z]) => cyl(0.075, 0.075, 0.04, [x, 0.62, z])),
  ]);

  // Chair faces -z (toward the table).
  const chairFrame = merge([
    box(0.62, 0.06, 0.6, [0, 0.42, 0]),
    ...[[-0.27, -0.26], [0.27, -0.26], [-0.27, 0.26], [0.27, 0.26]].map(([x, z]) =>
      cyl(0.035, 0.028, 0.42, [x!, 0.21, z!], undefined, 8),
    ),
    cyl(0.035, 0.035, 0.8, [-0.28, 0.82, 0.28], undefined, 8),
    cyl(0.035, 0.035, 0.8, [0.28, 0.82, 0.28], undefined, 8),
    box(0.64, 0.06, 0.07, [0, 1.22, 0.28]),
    box(0.06, 0.05, 0.5, [-0.32, 0.7, 0.02]),
    box(0.06, 0.05, 0.5, [0.32, 0.7, 0.02]),
    cyl(0.025, 0.025, 0.26, [-0.32, 0.56, -0.2], undefined, 6),
    cyl(0.025, 0.025, 0.26, [0.32, 0.56, -0.2], undefined, 6),
  ]);

  const chairCushion = merge([
    box(0.56, 0.08, 0.54, [0, 0.49, 0]),
    box(0.52, 0.62, 0.07, [0, 0.86, 0.28]),
  ]);

  return { frame, rim, inlay, chairFrame, chairCushion };
}

/** Seated player facing -z, origin on the floor under the chair. */
export function createSeatedPlayerModels() {
  const thobe = merge([
    cyl(0.2, 0.24, 0.56, [0, 0.86, 0.04]),
    ball(0.21, [0, 1.12, 0.04], [1.15, 0.5, 0.8]),
    box(0.44, 0.16, 0.5, [0, 0.62, -0.16]),
    cyl(0.2, 0.24, 0.5, [0, 0.32, -0.36]),
    cyl(0.08, 0.1, 0.06, [0, 1.22, 0.04]),
  ]);

  const arm = merge([
    capsule(0.065, 0.22, [0, 0, 0], [Math.PI / 2 - 0.25, 0, 0]),
  ]);
  const hand = merge([ball(0.06, [0, 0, 0])]);

  // Team-colored bisht worn over the thobe.
  const sash = merge([
    { geo: new CylinderGeometry(0.225, 0.265, 0.5, 14, 1, true, -Math.PI * 0.82, Math.PI * 1.64), at: [0, 0.86, 0.04] },
    ball(0.225, [0, 1.1, 0.05], [1.2, 0.45, 0.85]),
  ]);

  return { thobe, arm, hand, sash };
}

/** Standing player facing -z, origin on the floor. */
export function createStandingPlayerModels() {
  const thobe = merge([
    cyl(0.2, 0.3, 1.0, [0, 0.5, 0]),
    cyl(0.2, 0.21, 0.42, [0, 1.2, 0]),
    ball(0.21, [0, 1.4, 0], [1.15, 0.5, 0.8]),
    capsule(0.065, 0.42, [-0.27, 1.1, 0], [0, 0, -0.08]),
    capsule(0.065, 0.42, [0.27, 1.1, 0], [0, 0, 0.08]),
    cyl(0.08, 0.1, 0.06, [0, 1.5, 0]),
  ]);
  const hands = merge([ball(0.06, [-0.29, 0.8, 0]), ball(0.06, [0.29, 0.8, 0])]);
  const sash = merge([
    { geo: new CylinderGeometry(0.225, 0.33, 1.1, 14, 1, true, -Math.PI * 0.82, Math.PI * 1.64), at: [0, 0.86, 0] },
    ball(0.225, [0, 1.38, 0.01], [1.2, 0.45, 0.85]),
  ]);
  return { thobe, hands, sash };
}

/** Head with shemagh/ghutra and agal, origin at the neck, facing -z. */
export function createHeadModels() {
  const face = merge([
    cyl(0.06, 0.07, 0.1, [0, 0.04, 0]),
    ball(0.16, [0, 0.22, 0], [0.92, 1.08, 0.95]),
    ball(0.025, [0, 0.2, -0.155]),
  ]);
  const beard = merge([
    ball(0.14, [0, 0.14, -0.04], [1, 0.7, 0.9]),
    ball(0.018, [-0.055, 0.25, -0.14]),
    ball(0.018, [0.055, 0.25, -0.14]),
  ]);
  const scarf = merge([
    { geo: new SphereGeometry(0.185, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), at: [0, 0.24, 0.01] },
    { geo: new CylinderGeometry(0.18, 0.3, 0.42, 16, 1, true, -Math.PI * 0.78, Math.PI * 1.56), at: [0, 0.06, 0.03] },
  ]);
  const agal = merge([
    { geo: new TorusGeometry(0.16, 0.025, 6, 20), at: [0, 0.34, 0.01], rot: [Math.PI / 2, 0, 0] },
    { geo: new TorusGeometry(0.15, 0.022, 6, 20), at: [0, 0.38, 0.01], rot: [Math.PI / 2, 0, 0] },
  ]);
  return { face, beard, scarf, agal };
}

export function createPropModels() {
  const hourglassFrame = merge([
    cyl(0.16, 0.16, 0.04, [0, 0.02, 0]),
    cyl(0.16, 0.16, 0.04, [0, 0.46, 0]),
    cyl(0.015, 0.015, 0.44, [0.13, 0.24, 0], undefined, 6),
    cyl(0.015, 0.015, 0.44, [-0.13, 0.24, 0], undefined, 6),
  ]);
  const hourglassSand = merge([
    cyl(0.01, 0.12, 0.2, [0, 0.14, 0]),
    cyl(0.12, 0.01, 0.2, [0, 0.34, 0]),
  ]);
  const trophy = merge([
    cyl(0.12, 0.14, 0.06, [0, 0.03, 0]),
    cyl(0.03, 0.04, 0.16, [0, 0.14, 0]),
    cyl(0.16, 0.05, 0.22, [0, 0.32, 0]),
  ]);
  const pause = merge([
    box(0.08, 0.3, 0.08, [-0.07, 0.15, 0]),
    box(0.08, 0.3, 0.08, [0.07, 0.15, 0]),
  ]);
  const cardFan = merge([
    box(0.1, 0.14, 0.01, [-0.05, 0, 0], [0, 0, 0.35]),
    box(0.1, 0.14, 0.01, [0, 0.02, 0.005]),
    box(0.1, 0.14, 0.01, [0.05, 0, 0.01], [0, 0, -0.35]),
  ]);
  return { hourglassFrame, hourglassSand, trophy, pause, cardFan };
}
