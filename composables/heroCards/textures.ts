export type Suit = "spades" | "hearts" | "diamonds" | "clubs";

const W = 512;
const H = 716;

const CREAM = "#fbf4e6";
const INK = "#1b1f45";
const RED = "#d8341a";
const NAVY = "#1d2145";
const PLUM = "#4a2050";
const ORANGE = "#ff4600";
const AMBER = "#f59e0b";

function makeCanvas(width = W, height = H) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("2D canvas unavailable");
  return { canvas, ctx };
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawSuit(
  ctx: CanvasRenderingContext2D,
  suit: Suit,
  cx: number,
  cy: number,
  size: number,
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(size / 100, size / 100);
  ctx.fillStyle = suit === "hearts" || suit === "diamonds" ? RED : INK;
  ctx.beginPath();

  if (suit === "hearts") {
    ctx.moveTo(0, 44);
    ctx.bezierCurveTo(-18, 26, -50, 6, -50, -18);
    ctx.bezierCurveTo(-50, -40, -32, -50, -20, -48);
    ctx.bezierCurveTo(-10, -46, -3, -38, 0, -30);
    ctx.bezierCurveTo(3, -38, 10, -46, 20, -48);
    ctx.bezierCurveTo(32, -50, 50, -40, 50, -18);
    ctx.bezierCurveTo(50, 6, 18, 26, 0, 44);
  } else if (suit === "diamonds") {
    ctx.moveTo(0, -50);
    ctx.quadraticCurveTo(16, -22, 38, 0);
    ctx.quadraticCurveTo(16, 22, 0, 50);
    ctx.quadraticCurveTo(-16, 22, -38, 0);
    ctx.quadraticCurveTo(-16, -22, 0, -50);
  } else if (suit === "spades") {
    ctx.moveTo(0, -50);
    ctx.bezierCurveTo(16, -28, 50, -8, 50, 12);
    ctx.bezierCurveTo(50, 32, 32, 40, 20, 36);
    ctx.bezierCurveTo(12, 33, 7, 28, 4, 22);
    ctx.bezierCurveTo(5, 34, 10, 44, 18, 50);
    ctx.lineTo(-18, 50);
    ctx.bezierCurveTo(-10, 44, -5, 34, -4, 22);
    ctx.bezierCurveTo(-7, 28, -12, 33, -20, 36);
    ctx.bezierCurveTo(-32, 40, -50, 32, -50, 12);
    ctx.bezierCurveTo(-50, -8, -16, -28, 0, -50);
  } else {
    ctx.arc(0, -24, 22, 0, Math.PI * 2);
    ctx.moveTo(48, 8);
    ctx.arc(26, 8, 22, 0, Math.PI * 2);
    ctx.moveTo(-4, 8);
    ctx.arc(-26, 8, 22, 0, Math.PI * 2);
    ctx.moveTo(14, 0);
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-5, 4);
    ctx.bezierCurveTo(-5, 28, -10, 42, -18, 50);
    ctx.lineTo(18, 50);
    ctx.bezierCurveTo(10, 42, 5, 28, 5, 4);
    ctx.closePath();
  }

  ctx.fill();
  ctx.restore();
}

function drawIndex(ctx: CanvasRenderingContext2D, rank: string, suit: Suit) {
  ctx.fillStyle = suit === "hearts" || suit === "diamonds" ? RED : INK;
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.font = `700 ${rank.length > 1 ? 74 : 88}px Georgia, "Times New Roman", serif`;
  ctx.fillText(rank, 72, 112, 92);
  drawSuit(ctx, suit, 72, 156, 56);
}

const PIPS: Record<string, [number, number][]> = {
  "9": [
    [-1, -1.5],
    [1, -1.5],
    [-1, -0.5],
    [1, -0.5],
    [0, 0],
    [-1, 0.5],
    [1, 0.5],
    [-1, 1.5],
    [1, 1.5],
  ],
  "10": [
    [-1, -1.5],
    [1, -1.5],
    [0, -1],
    [-1, -0.5],
    [1, -0.5],
    [-1, 0.5],
    [1, 0.5],
    [0, 1],
    [-1, 1.5],
    [1, 1.5],
  ],
};

export function createFaceCanvas(rank: string, suit: Suit) {
  const { canvas, ctx } = makeCanvas();
  const paper = ctx.createLinearGradient(0, 0, W, H);
  paper.addColorStop(0, "#fffaf0");
  paper.addColorStop(1, "#f1e4cc");
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, W, H);

  roundRect(ctx, 16, 16, W - 32, H - 32, 26);
  ctx.strokeStyle = "rgba(245, 158, 11, 0.55)";
  ctx.lineWidth = 3;
  ctx.stroke();

  drawIndex(ctx, rank, suit);
  ctx.save();
  ctx.translate(W, H);
  ctx.rotate(Math.PI);
  drawIndex(ctx, rank, suit);
  ctx.restore();

  const pips = PIPS[rank];
  if (pips) {
    for (const [px, py] of pips) {
      ctx.save();
      ctx.translate(W / 2 + px * 82, H / 2 + py * 138);
      if (py > 0) ctx.rotate(Math.PI);
      drawSuit(ctx, suit, 0, 0, 84);
      ctx.restore();
    }
  } else if (rank === "A") {
    ctx.save();
    ctx.translate(W / 2, H / 2);
    ctx.rotate(Math.PI / 4);
    ctx.strokeStyle = AMBER;
    ctx.lineWidth = 4;
    ctx.strokeRect(-128, -128, 256, 256);
    ctx.strokeStyle = "rgba(255, 70, 0, 0.45)";
    ctx.lineWidth = 2;
    ctx.strokeRect(-146, -146, 292, 292);
    ctx.restore();
    drawSuit(ctx, suit, W / 2, H / 2, 190);
  } else {
    // Court card: framed panel with a large rank and suit.
    roundRect(ctx, 132, 110, W - 264, H - 220, 22);
    const panel = ctx.createLinearGradient(0, 110, 0, H - 110);
    panel.addColorStop(0, "#fdf0d5");
    panel.addColorStop(1, "#f6dfb4");
    ctx.fillStyle = panel;
    ctx.fill();
    ctx.strokeStyle = AMBER;
    ctx.lineWidth = 5;
    ctx.stroke();

    roundRect(ctx, 146, 124, W - 292, H - 248, 14);
    ctx.strokeStyle = "rgba(29, 33, 69, 0.35)";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = suit === "hearts" || suit === "diamonds" ? RED : INK;
    ctx.font = '700 190px Georgia, "Times New Roman", serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(rank, W / 2, H / 2 - 70);
    drawSuit(ctx, suit, W / 2, H / 2 + 120, 110);
  }

  return canvas;
}

export function createBackCanvas(logo?: HTMLImageElement) {
  const { canvas, ctx } = makeCanvas();
  ctx.fillStyle = CREAM;
  ctx.fillRect(0, 0, W, H);

  roundRect(ctx, 22, 22, W - 44, H - 44, 24);
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, "#262b63");
  bg.addColorStop(0.55, NAVY);
  bg.addColorStop(1, PLUM);
  ctx.fillStyle = bg;
  ctx.fill();

  ctx.save();
  ctx.clip();
  ctx.strokeStyle = "rgba(245, 158, 11, 0.22)";
  ctx.lineWidth = 2;
  const step = 40;
  for (let i = -H; i < W + H; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + H, H);
    ctx.moveTo(i, 0);
    ctx.lineTo(i - H, H);
    ctx.stroke();
  }
  ctx.restore();

  roundRect(ctx, 40, 40, W - 80, H - 80, 16);
  ctx.strokeStyle = ORANGE;
  ctx.lineWidth = 8;
  ctx.stroke();
  roundRect(ctx, 56, 56, W - 112, H - 112, 10);
  ctx.strokeStyle = AMBER;
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.beginPath();
  ctx.arc(0, 0, 150, 0, Math.PI * 2);
  ctx.fillStyle = NAVY;
  ctx.fill();
  ctx.strokeStyle = AMBER;
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 136, 0, Math.PI * 2);
  ctx.strokeStyle = ORANGE;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();

  if (logo) {
    const lw = 220;
    const lh = (lw * logo.naturalHeight) / logo.naturalWidth;
    ctx.drawImage(logo, (W - lw) / 2, (H - lh) / 2, lw, lh);
  } else {
    drawSuit(ctx, "diamonds", W / 2, H / 2, 150);
  }

  return canvas;
}

export function createShadowCanvas() {
  const { canvas, ctx } = makeCanvas(256, 256);
  const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, "rgba(8, 6, 24, 0.75)");
  g.addColorStop(0.5, "rgba(8, 6, 24, 0.35)");
  g.addColorStop(1, "rgba(8, 6, 24, 0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  return canvas;
}

export function loadImage(src: string) {
  return new Promise<HTMLImageElement | undefined>((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(undefined);
    img.src = src;
  });
}
