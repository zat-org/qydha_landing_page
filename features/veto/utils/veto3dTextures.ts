import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from "three";

const FONT = "Alexandria, Tahoma, Arial, sans-serif";
const SCALE = 2;
const ARABIC = /[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/;

function surface(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.ceil(width));
  canvas.height = Math.max(1, Math.ceil(height));
  const ctx = canvas.getContext("2d")!;
  return { canvas, ctx };
}

function toTexture(canvas: HTMLCanvasElement, srgb = true) {
  const texture = new CanvasTexture(canvas);
  if (srgb) texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

export async function loadVetoFont() {
  if (!document.fonts) return;
  try {
    await Promise.race([
      Promise.all([
        document.fonts.load(`700 26px Alexandria`, "نشرة الفيتو"),
        document.fonts.load(`700 26px Alexandria`, "0123456789+-"),
      ]),
      new Promise((resolve) => setTimeout(resolve, 1500)),
    ]);
  } catch {
    /* fall back to the system Arabic face */
  }
}

export type LabelSpec = {
  text: string;
  width: number;
  height: number;
  size: number;
  color: string;
  glow?: string;
  numeric?: boolean;
};

/** Transparent label texture; shrinks long text before truncating it. */
export function createLabelTexture(spec: LabelSpec) {
  const { canvas, ctx } = surface(spec.width * SCALE, spec.height * SCALE);
  ctx.scale(SCALE, SCALE);
  const maxWidth = spec.width * 0.94;
  let size = spec.size;
  const minSize = spec.size * 0.62;
  ctx.font = `700 ${size}px ${FONT}`;
  while (size > minSize && ctx.measureText(spec.text).width > maxWidth) {
    size -= 0.5;
    ctx.font = `700 ${size}px ${FONT}`;
  }
  let text = spec.text;
  if (ctx.measureText(text).width > maxWidth) {
    while (text.length > 1 && ctx.measureText(`${text}…`).width > maxWidth) {
      text = text.slice(0, -1);
    }
    text = `${text}…`;
  }

  ctx.direction = !spec.numeric && ARABIC.test(text) ? "rtl" : "ltr";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const x = spec.width / 2;
  const y = spec.height / 2 + size * 0.04;

  ctx.shadowColor = "rgba(0,0,0,0.85)";
  ctx.shadowBlur = 3 * SCALE;
  ctx.shadowOffsetY = 1.5 * SCALE;
  ctx.fillStyle = spec.color;
  ctx.fillText(text, x, y);

  if (spec.glow) {
    ctx.shadowColor = spec.glow;
    ctx.shadowBlur = 10 * SCALE;
    ctx.shadowOffsetY = 0;
    ctx.fillText(text, x, y);
  }
  return toTexture(canvas);
}

/** Vertical metal gradient between two colours. */
export function createPanelTexture(top: string, mid: string, bottom: string) {
  const { canvas, ctx } = surface(8, 128);
  const g = ctx.createLinearGradient(0, 0, 0, 128);
  g.addColorStop(0, top);
  g.addColorStop(0.45, mid);
  g.addColorStop(1, bottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 8, 128);
  return toTexture(canvas);
}

/** Fine horizontal brushing used as a roughness map. */
export function createBrushedTexture() {
  const { canvas, ctx } = surface(256, 256);
  ctx.fillStyle = "#b4b4b4";
  ctx.fillRect(0, 0, 256, 256);
  let seed = 7;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  for (let i = 0; i < 900; i++) {
    const v = 140 + Math.floor(rand() * 80);
    ctx.fillStyle = `rgba(${v},${v},${v},0.5)`;
    ctx.fillRect(rand() * 256 - 40, rand() * 256, 30 + rand() * 120, 1);
  }
  const texture = toTexture(canvas, false);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  return texture;
}

/** Soft rounded shadow or glow sprite. */
export function createSoftTexture() {
  const { canvas, ctx } = surface(128, 128);
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.5, "rgba(255,255,255,0.55)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return toTexture(canvas);
}

export function createDotTexture() {
  const { canvas, ctx } = surface(32, 32);
  const g = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.35, "rgba(255,255,255,0.6)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 32, 32);
  return toTexture(canvas);
}

/** Horizontal accent falloff for the lit rail. */
export function createRailTexture(color: string, dark: string) {
  const { canvas, ctx } = surface(256, 4);
  const g = ctx.createLinearGradient(0, 0, 256, 0);
  g.addColorStop(0, dark);
  g.addColorStop(0.35, color);
  g.addColorStop(0.7, color);
  g.addColorStop(1, dark);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 4);
  return toTexture(canvas);
}
