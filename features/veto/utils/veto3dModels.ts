import { ExtrudeGeometry, Shape, ShapeGeometry } from "three";

type Point = readonly [number, number];

/** SVG outline mapped into a w×h box centred on the origin, y up. */
function outline(
  points: readonly Point[],
  vw: number,
  vh: number,
  w: number,
  h: number,
) {
  const shape = new Shape();
  points.forEach(([x, y], i) => {
    const px = (x / vw) * w - w / 2;
    const py = h / 2 - (y / vh) * h;
    if (i === 0) shape.moveTo(px, py);
    else shape.lineTo(px, py);
  });
  shape.closePath();
  return shape;
}

export function roundedShape(w: number, h: number, radius: number) {
  const r = Math.max(0, Math.min(radius, w / 2, h / 2));
  const x = -w / 2;
  const y = -h / 2;
  const s = new Shape();
  if (r < 0.01) {
    s.moveTo(x, y);
    s.lineTo(x + w, y);
    s.lineTo(x + w, y + h);
    s.lineTo(x, y + h);
    s.closePath();
    return s;
  }
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false);
  s.lineTo(x + w, y + h - r);
  s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false);
  s.lineTo(x + r, y + h);
  s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(x, y + r);
  s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false);
  return s;
}

/** Extruded slab whose front face sits on z = 0. */
export function slab(shape: Shape, depth: number, bevel: number) {
  const geo = new ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelOffset: -bevel,
    bevelSegments: 3,
    curveSegments: 8,
  });
  geo.translate(0, 0, -(depth + bevel));
  return geo;
}

/** Flat face with 0..1 UVs across the w×h box. */
export function face(shape: Shape, w: number, h: number) {
  const geo = new ShapeGeometry(shape, 8);
  const pos = geo.attributes.position!;
  const uv = geo.attributes.uv!;
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, pos.getX(i) / w + 0.5, pos.getY(i) / h + 0.5);
  }
  uv.needsUpdate = true;
  return geo;
}

/** Thin quad along a segment, used for lit edge trims. */
export function strip(a: Point, b: Point, thickness: number) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = Math.hypot(dx, dy) || 1;
  const nx = (-dy / len) * (thickness / 2);
  const ny = (dx / len) * (thickness / 2);
  const s = new Shape();
  s.moveTo(a[0] + nx, a[1] + ny);
  s.lineTo(b[0] + nx, b[1] + ny);
  s.lineTo(b[0] - nx, b[1] - ny);
  s.lineTo(a[0] - nx, a[1] - ny);
  s.closePath();
  return s;
}

function mapper(vw: number, vh: number, w: number, h: number) {
  return (x: number, y: number): Point => [
    (x / vw) * w - w / 2,
    h / 2 - (y / vh) * h,
  ];
}

export function barShapes(w: number, h: number) {
  const k = h / 74;
  const x = -w / 2;
  const y = h / 2;
  const body = new Shape();
  body.moveTo(x, y);
  body.lineTo(x + w - 40 * k, y);
  body.lineTo(x + w, y - 18 * k);
  body.lineTo(x + w, y - h);
  body.lineTo(x, y - h);
  body.closePath();

  const inset = 3 * k;
  const panel = new Shape();
  panel.moveTo(x + 10 * k, y - inset);
  panel.lineTo(x + w - 28 * k, y - inset);
  panel.lineTo(x + w - 4 * k, y - 21 * k);
  panel.lineTo(x + w - 4 * k, y - h + 5 * k);
  panel.lineTo(x, y - h + 5 * k);
  panel.closePath();

  const rail = strip([x, y - h + 3 * k], [x + w, y - h + 3 * k], 3.2 * k);
  const railBed = strip([x, y - h + 3 * k], [x + w, y - h + 3 * k], 7 * k);
  const lip = strip(
    [x + 9 * k, y - 8 * k],
    [x + w - 35 * k, y - 8 * k],
    1.2 * k,
  );
  return { body, panel, rail, railBed, lip };
}

const CARD_W = 264.5;
const CARD_H = 52.35;

export function cardShapes(w: number, h: number) {
  const m = mapper(CARD_W, CARD_H, w, h);
  const body = outline(
    [
      [23.7, 0.75],
      [249.7, 0.75],
      [263.7, 14.75],
      [239.7, 51.75],
      [8.7, 51.75],
      [0.7, 39.75],
    ],
    CARD_W,
    CARD_H,
    w,
    h,
  );
  const t = Math.max(1.2, h * 0.04);
  const trimTop = strip(m(24, 2.2), m(249, 2.2), t);
  const trimCorner = strip(m(249, 2.2), m(262, 15), t);
  const trimBottom = strip(m(24, 49.6), m(238, 49.6), Math.max(0.8, h * 0.02));
  return { body, trimTop, trimCorner, trimBottom };
}

const TITLE_W = 516;
const TITLE_H = 81.6;

export function titleShapes(w: number, h: number) {
  const m = mapper(TITLE_W, TITLE_H, w, h);
  const o = (pts: Point[]) => outline(pts, TITLE_W, TITLE_H, w, h);
  const back = o([
    [67, 8.1],
    [511, 8.1],
    [456, 79.1],
    [8, 79.1],
  ]);
  const front = o([
    [87, 1.1],
    [509, 1.1],
    [454, 78.1],
    [30, 78.1],
  ]);
  const inner = o([
    [89, 3.6],
    [504.5, 3.6],
    [452.5, 75.6],
    [34.5, 75.6],
  ]);
  const blade = o([
    [53, 8.1],
    [74, 8.1],
    [23, 75.1],
    [0, 75.1],
  ]);
  const k = h / TITLE_H;
  const under = strip(m(38, 73), m(450, 73), 3.4 * k);
  const top = strip(m(92, 5), m(500, 5), 1.1 * k);
  return { back, front, inner, blade, under, top };
}

const TIP_W = 112;
const TIP_H = 66.3;

export function tipShapes(w: number, h: number) {
  const m = mapper(TIP_W, TIP_H, w, h);
  const o = (pts: Point[]) => outline(pts, TIP_W, TIP_H, w, h);
  const back = o([
    [14, 0],
    [52, 0],
    [112, 62],
    [77, 62],
  ]);
  const blade = o([
    [26, 0],
    [50, 0],
    [110, 62],
    [87, 62],
  ]);
  const wedge = o([
    [0, 6],
    [15, 6],
    [74, 66],
    [0, 66],
  ]);
  const t = Math.max(0.8, h * 0.018);
  const grooves = [
    strip(m(4, 11), m(42, 66), t),
    strip(m(14, 8), m(53, 66), t),
    strip(m(25, 13), m(64, 66), t),
  ];
  return { back, blade, wedge, grooves };
}

export function scoreShapes(w: number, h: number, radius: number) {
  const ring = Math.max(1.4, h * 0.06);
  const r = Math.min(radius, h / 2, w / 2);
  return {
    rim: roundedShape(w, h, r),
    plate: roundedShape(w - ring * 2, h - ring * 2, Math.max(0, r - ring)),
  };
}
