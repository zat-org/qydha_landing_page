import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from "three";

export type Bracket3DTableData = {
  id: string;
  state: string;
  statusText: string;
  table: string;
  sakkaCount: number;
  sakkaText: string;
  us: [string, string];
  them: [string, string];
  usSeated: boolean;
  themSeated: boolean;
  score: [number, number] | null;
  sakkaScore: [number, number] | null;
  usTeam: string;
  themTeam: string;
  winner: "us" | "them" | null;
  dimmed: boolean;
  requester: boolean;
};

export const TEAM_COLORS = { us: "#0f7a4f", them: "#a3243b" } as const;

export const STATE_COLORS: Record<string, string> = {
  Created: "#f59e0b",
  Running: "#22c55e",
  Paused: "#8b5cf6",
  Ended: "#a8a29e",
};

const FONT = "Alexandria, Tahoma, Arial, sans-serif";

function surface(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;
  return { canvas, ctx };
}

function toTexture(canvas: HTMLCanvasElement) {
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function fitText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number) {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let value = text;
  while (value.length > 1 && ctx.measureText(`${value}…`).width > maxWidth) {
    value = value.slice(0, -1);
  }
  return `${value}…`;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function triangle(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  ctx.beginPath();
  ctx.moveTo(x, y + h);
  ctx.lineTo(x + w / 2, y);
  ctx.lineTo(x + w, y + h);
  ctx.closePath();
  ctx.fill();
}

export function loadLogoImage(src: string) {
  return new Promise<HTMLImageElement | null>((resolve) => {
    const image = new Image();
    // WebGL can only use cross-origin images that allow CORS.
    image.crossOrigin = "anonymous";
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = src;
  });
}

export function createLogoTexture(image: HTMLImageElement) {
  const ratio = (image.naturalWidth || 106) / (image.naturalHeight || 81);
  const scale = 1024 / Math.max(ratio, 1);
  const { canvas, ctx } = surface(Math.max(1, Math.round(scale * ratio)), Math.max(1, Math.round(scale)));
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  return { texture: toTexture(canvas), ratio };
}

export function createFeltTexture(logo: HTMLImageElement | null, felt: string) {
  const size = 512;
  const { canvas, ctx } = surface(size, size);
  const gradient = ctx.createRadialGradient(size / 2, size / 2, 20, size / 2, size / 2, size * 0.7);
  gradient.addColorStop(0, felt);
  gradient.addColorStop(1, "#0c2a20");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = "rgba(232, 184, 92, 0.7)";
  ctx.lineWidth = 5;
  roundRect(ctx, 18, 18, size - 36, size - 36, 20);
  ctx.stroke();
  ctx.fillStyle = "rgba(232, 184, 92, 0.45)";
  for (let i = 0; i < 12; i++) {
    triangle(ctx, 40 + i * 36, 30, 24, 14);
  }

  if (logo) {
    const ratio = (logo.naturalWidth || 106) / (logo.naturalHeight || 81);
    const w = 290;
    const h = w / ratio;
    ctx.save();
    ctx.translate(size / 2, size / 2);
    ctx.rotate(Math.PI / 4);
    ctx.drawImage(logo, -w / 2, -h / 2, w, h);
    ctx.restore();
  }
  return toTexture(canvas);
}

export function createFloorTexture(base: string, line: string) {
  const { canvas, ctx } = surface(256, 256);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = line;
  ctx.lineWidth = 2;
  ctx.strokeRect(0, 0, 256, 256);
  return toTexture(canvas);
}

/** Sadu weaving pattern used for rugs and trims. */
export function createSaduTexture(base = "#7a1f1f") {
  const { canvas, ctx } = surface(512, 512);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 512, 512);
  const bands = ["#1c1917", "#f5e6c8", "#c2410c", "#f5e6c8", "#1c1917"];
  bands.forEach((color, i) => {
    ctx.fillStyle = color;
    ctx.fillRect(0, 24 + i * 14, 512, 14);
    ctx.fillRect(0, 512 - 38 - i * 14, 512, 14);
  });
  ctx.fillStyle = "#f5e6c8";
  for (let i = 0; i < 16; i++) {
    triangle(ctx, i * 32, 104, 32, 24);
    ctx.save();
    ctx.translate(i * 32 + 16, 408);
    ctx.scale(1, -1);
    triangle(ctx, -16, 0, 32, 24);
    ctx.restore();
  }
  ctx.strokeStyle = "#e8b85c";
  ctx.lineWidth = 6;
  for (let i = 0; i < 4; i++) {
    const cx = 64 + i * 128;
    ctx.beginPath();
    ctx.moveTo(cx, 176);
    ctx.lineTo(cx + 50, 256);
    ctx.lineTo(cx, 336);
    ctx.lineTo(cx - 50, 256);
    ctx.closePath();
    ctx.stroke();
  }
  return toTexture(canvas);
}

export function createShemaghTexture() {
  const { canvas, ctx } = surface(128, 128);
  ctx.fillStyle = "#fafafa";
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = "#c0262d";
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      if ((x + y) % 2 === 0) ctx.fillRect(x * 16, y * 16, 12, 12);
    }
  }
  const texture = toTexture(canvas);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.repeat.set(3, 2);
  return texture;
}

export function createTableNumberTexture(table: string, state: string) {
  const { canvas, ctx } = surface(256, 192);
  ctx.fillStyle = "#1c1917";
  ctx.fillRect(0, 0, 256, 192);
  ctx.strokeStyle = "#e0a526";
  ctx.lineWidth = 8;
  roundRect(ctx, 10, 10, 236, 172, 18);
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.direction = "rtl";
  ctx.fillStyle = "#fcd34d";
  ctx.font = `600 28px ${FONT}`;
  ctx.fillText("طاولة", 128, 48);

  ctx.fillStyle = "#ffffff";
  let size = 84;
  ctx.font = `800 ${size}px ${FONT}`;
  while (size > 30 && ctx.measureText(table).width > 210) {
    size -= 6;
    ctx.font = `800 ${size}px ${FONT}`;
  }
  ctx.fillText(fitText(ctx, table, 210), 128, 118);

  ctx.fillStyle = STATE_COLORS[state] ?? STATE_COLORS.Created!;
  ctx.fillRect(70, 164, 116, 8);
  return toTexture(canvas);
}

export function createSakkaTexture(count: number, label: string) {
  const { canvas, ctx } = surface(256, 256);
  ctx.fillStyle = "#fbf3e4";
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = "#8a5a2b";
  ctx.lineWidth = 8;
  roundRect(ctx, 10, 10, 236, 236, 20);
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.direction = "rtl";
  ctx.fillStyle = "#7c4a1e";
  ctx.font = `600 28px ${FONT}`;
  ctx.fillText("عدد الصكات", 128, 52);

  ctx.fillStyle = "#1c1917";
  ctx.font = `800 96px ${FONT}`;
  ctx.fillText(count > 0 ? String(count) : "—", 128, 132);

  ctx.fillStyle = "#7c4a1e";
  ctx.font = `600 26px ${FONT}`;
  ctx.fillText(fitText(ctx, label, 210), 128, 210);
  return toTexture(canvas);
}

export function createStageLabelTexture(label: string, isFinal: boolean) {
  const { canvas, ctx } = surface(1024, 160);
  ctx.fillStyle = isFinal ? "#0f5132" : "#2a1d14";
  ctx.fillRect(0, 0, 1024, 160);
  ctx.strokeStyle = "#e0a526";
  ctx.lineWidth = 8;
  roundRect(ctx, 8, 8, 1008, 144, 16);
  ctx.stroke();
  ctx.fillStyle = "#e0a526";
  for (const x of [40, 90, 904, 954]) triangle(ctx, x, 60, 30, 40);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.direction = "rtl";
  ctx.fillStyle = "#fde68a";
  ctx.font = `800 76px ${FONT}`;
  ctx.fillText(fitText(ctx, label, 740), 512, 84);
  return toTexture(canvas);
}

/** One team's panel on the table's score stand: score on the inner side, players outside. */
export function createTeamScoreTexture(
  side: "us" | "them",
  score: number | null,
  sakkaScore: number | null,
  outcome: "won" | "lost" | null,
  players: [string, string],
  teamName = "",
) {
  const w = 512;
  const h = 256;
  const { canvas, ctx } = surface(w, h);
  ctx.fillStyle = outcome === "lost" ? "#44403c" : TEAM_COLORS[side];
  ctx.fillRect(0, 0, w, h);

  const scoreX = side === "us" ? 0 : w - 176;
  const nameX = side === "us" ? 176 : 0;
  ctx.fillStyle = "rgba(0,0,0,0.32)";
  ctx.fillRect(scoreX, 0, 176, h);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#ffffff";
  const cx = scoreX + 88;
  if (score == null) {
    ctx.font = `800 96px ${FONT}`;
    ctx.fillText("–", cx, h / 2);
  } else {
    ctx.font = `800 ${score > 99 ? 76 : 120}px ${FONT}`;
    ctx.fillText(String(score), cx, sakkaScore == null ? h / 2 + 6 : 104);
    if (sakkaScore != null) {
      ctx.fillStyle = "#fde68a";
      ctx.font = `700 48px ${FONT}`;
      ctx.fillText(String(sakkaScore), cx, 208);
    }
  }

  ctx.direction = "rtl";
  const lines = [teamName, ...players].filter(Boolean);
  const nx = nameX + 168;
  const step = lines.length > 2 ? 68 : 84;
  const start = h / 2 - ((lines.length - 1) * step) / 2;
  lines.forEach((line, i) => {
    const isTitle = i === 0 && !!teamName;
    ctx.fillStyle = isTitle || outcome === "won" ? "#fde68a" : "#ffffff";
    ctx.font = `${isTitle ? 800 : 700} ${isTitle ? 40 : 52}px ${FONT}`;
    ctx.fillText(fitText(ctx, line, 300), nx, start + i * step + 4);
  });

  if (outcome === "won") {
    ctx.strokeStyle = "#fcd34d";
    ctx.lineWidth = 12;
    ctx.strokeRect(6, 6, w - 12, h - 12);
  }
  return toTexture(canvas);
}

export function createStatusTexture(text: string, state: string, requester: boolean) {
  const { canvas, ctx } = surface(1024, 112);
  ctx.fillStyle = "#1c1917";
  ctx.fillRect(0, 0, 1024, 112);
  ctx.fillStyle = "#c99a45";
  for (let i = 0; i < 6; i++) {
    triangle(ctx, 30 + i * 44, 36, 30, 36);
    triangle(ctx, 1024 - 60 - i * 44, 36, 30, 36);
  }
  ctx.fillStyle = STATE_COLORS[state] ?? STATE_COLORS.Created!;
  roundRect(ctx, 332, 10, 360, 92, 46);
  ctx.fill();
  if (requester) {
    ctx.strokeStyle = "#fbbf24";
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, 1014, 102);
  }
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.direction = "rtl";
  ctx.fillStyle = state === "Paused" ? "#ffffff" : "#1c1917";
  ctx.font = `800 58px ${FONT}`;
  ctx.fillText(fitText(ctx, text, 320), 512, 60);
  return toTexture(canvas);
}
