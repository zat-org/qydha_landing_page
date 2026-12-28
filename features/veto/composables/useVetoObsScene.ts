import {
  Color,
  DirectionalLight,
  Group,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  NeutralToneMapping,
  PerspectiveCamera,
  Plane,
  PlaneGeometry,
  PMREMGenerator,
  PointLight,
  Scene,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
} from "three";
import type { BufferGeometry, Material, Object3D, Shape, Texture } from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import type { VetoObsDesign } from "~/features/veto/types/obsDesign";
import {
  barShapes,
  cardShapes,
  face,
  scoreShapes,
  slab,
  tipShapes,
  titleShapes,
} from "~/features/veto/utils/veto3dModels";
import {
  createBrushedTexture,
  createDotTexture,
  createLabelTexture,
  createPanelTexture,
  createRailTexture,
  createSoftTexture,
  loadVetoFont,
} from "~/features/veto/utils/veto3dTextures";
import type { LabelSpec } from "~/features/veto/utils/veto3dTextures";

export type VetoSceneItem = { id: string; name: string; score: number };
export type VetoScenePop = {
  key: string;
  id: string;
  name: string;
  delta: number;
  x: number;
  delay: number;
  swing: 1 | -1;
};

export type VetoSceneState = {
  design: VetoObsDesign;
  items: VetoSceneItem[];
  entering: Set<string>;
  flashes: Map<string, 1 | -1>;
  pops: VetoScenePop[];
};

export const VETO_PREVIEW_STAGE = 240;

const UP = "#22c55e";
const DOWN = "#ef4444";
const RISE_HOLD = 1000;
const ENTER_MS = 750;

const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const easeOut = (t: number) => 1 - Math.pow(1 - clamp01(t), 3);
const mod = (v: number, m: number) => ((v % m) + m) % m;

function color(hex: string) {
  let v = hex.trim();
  if (/^#[0-9a-fA-F]{8}$/.test(v)) v = v.slice(0, 7);
  return new Color(v);
}
const css = (c: Color) => `#${c.getHexString()}`;
const mix = (a: Color, b: Color | string, t: number) =>
  a.clone().lerp(new Color(b), t);

class Bag {
  private items: { dispose: () => void }[] = [];
  add<T extends { dispose: () => void }>(item: T) {
    this.items.push(item);
    return item;
  }
  clear() {
    for (const item of this.items) item.dispose();
    this.items = [];
  }
}

type CardKit = {
  w: number;
  h: number;
  body: BufferGeometry;
  face: BufferGeometry;
  trimTop: BufferGeometry;
  trimCorner: BufferGeometry;
  trimBottom: BufferGeometry;
  rim: BufferGeometry;
  plate: BufferGeometry;
  nameGeo: BufferGeometry;
  scoreGeo: BufferGeometry;
  glowGeo: BufferGeometry;
  nameX: number;
  nameW: number;
  scoreX: number;
  scoreW: number;
  scoreH: number;
  labelH: number;
};

type CardView = {
  id: string;
  slot: number;
  group: Group;
  body: Group;
  trims: Mesh[];
  rim: Mesh;
  score: Mesh<BufferGeometry, MeshBasicMaterial>;
  glow: Mesh<BufferGeometry, MeshBasicMaterial>;
  item: VetoSceneItem;
  flash: 0 | 1 | -1;
};

type PopView = {
  pop: VetoScenePop;
  start: number;
  group: Group;
  swing: Group;
  materials: Material[];
  bag: Bag;
  sparkMat: SpriteMaterial;
  sparks: {
    sprite: Sprite;
    vx: number;
    vy: number;
    vz: number;
    life: number;
  }[];
};

function createScene(
  host: HTMLElement,
  renderer: WebGLRenderer,
  preview: boolean,
  onFail: () => void,
) {
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = NeutralToneMapping;
  renderer.toneMappingExposure = 1;
  renderer.setClearColor(0x000000, 0);
  renderer.localClippingEnabled = true;

  const canvas = renderer.domElement;
  Object.assign(canvas.style, {
    display: "block",
    width: "100%",
    height: "100%",
  });
  host.appendChild(canvas);

  const scene = new Scene();
  const camera = new PerspectiveCamera(22, 1, 10, 20000);

  const pmrem = new PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const env = pmrem.fromScene(room, 0.04);
  scene.environment = env.texture;
  scene.environmentIntensity = 0.18;
  room.dispose();
  pmrem.dispose();

  const hemi = new HemisphereLight(0xe8ecff, 0x1a0808, 0.5);
  const key = new DirectionalLight(0xfff3e6, 1.8);
  key.position.set(-0.5, 1, 0.45);
  const rimLight = new DirectionalLight(0xff2938, 1.2);
  rimLight.position.set(0.9, -0.5, 0.1);
  const fill = new DirectionalLight(0xcfd8ff, 0.35);
  fill.position.set(0.8, 0.3, 0.6);
  const sweep = new PointLight(0xffffff, 0, 0, 0);
  scene.add(hemi, key, rimLight, fill, sweep);

  const shared = new Bag();
  const brushed = shared.add(createBrushedTexture());
  const soft = shared.add(createSoftTexture());
  const dot = shared.add(createDotTexture());

  const rail = new Group();
  const fx = new Group();
  scene.add(rail, fx);

  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let state: VetoSceneState | null = null;
  let width = 1;
  let height = 1;
  let lost = false;
  let disposed = false;
  let frame = 0;
  let last = 0;
  let elapsed = 0;
  let offset = 0;
  let layoutKey = "";
  let itemsKey = "";

  // Layout-scoped resources
  const layoutBag = new Bag();
  const cardBag = new Bag();
  const labels = new Map<string, Texture>();
  let cards: CardView[] = [];
  const pops = new Map<string, PopView>();
  const popStarts = new Map<string, number>();
  const enterStart = new Map<string, number>();
  const flashStart = new Map<string, number>();
  let track = new Group();

  let L = {
    frameH: 96,
    frameY: 0,
    trackL: 0,
    trackR: 0,
    stride: 1,
    scrolling: false,
    loop: 1,
    speed: 55,
  };
  let kit: CardKit;
  let clip: Plane[] = [];
  let mats: ReturnType<typeof makeMaterials>;
  let railMat: MeshPhysicalMaterial;
  let accent = new Color("#ff2938");

  function makeMaterials(d: VetoObsDesign, bag: Bag, planes: Plane[] | null) {
    const a = color(d.accentColor);
    const barA = color(d.barBgStart);
    const barB = color(d.barBgEnd);
    const scoreBg = color(d.scoreBg);
    const cardTex = bag.add(
      createPanelTexture(
        css(mix(barB, "#ffffff", 0.16)),
        css(mix(barA, "#ffffff", 0.04)),
        css(mix(barB, "#ffffff", 0.06)),
      ),
    );
    const m = (p: ConstructorParameters<typeof MeshPhysicalMaterial>[0]) =>
      bag.add(new MeshPhysicalMaterial({ ...p, clippingPlanes: planes }));
    const lit = (c: Color) =>
      m({
        color: c,
        emissive: c,
        emissiveIntensity: 0.6,
        roughness: 0.35,
        metalness: 0.2,
        clearcoat: 0.3,
      });
    return {
      body: m({
        color: mix(barB, "#ffffff", 0.2),
        metalness: 0.7,
        roughness: 0.35,
        clearcoat: 0.2,
        clearcoatRoughness: 0.3,
      }),
      face: m({
        map: cardTex,
        roughnessMap: brushed,
        metalness: 0.35,
        roughness: 0.6,
        specularIntensity: 0.4,
        clearcoat: 0.15,
        clearcoatRoughness: 0.35,
      }),
      trim: lit(mix(a, "#000000", 0.2)),
      trimUp: m({
        color: UP,
        emissive: UP,
        emissiveIntensity: 1.4,
        roughness: 0.3,
      }),
      trimDown: m({
        color: DOWN,
        emissive: DOWN,
        emissiveIntensity: 1.4,
        roughness: 0.3,
      }),
      rim: lit(a),
      bottom: m({
        color: mix(barB, "#ffffff", 0.25),
        metalness: 0.8,
        roughness: 0.35,
      }),
      plate: m({
        color: scoreBg,
        metalness: 0.2,
        roughness: 0.4,
        specularIntensity: 0.3,
        clearcoat: 0.2,
        clearcoatRoughness: 0.3,
      }),
    };
  }

  function label(spec: LabelSpec) {
    const k = JSON.stringify(spec);
    let tex = labels.get(k);
    if (!tex) {
      tex = createLabelTexture(spec);
      labels.set(k, tex);
    }
    return tex;
  }

  function labelMat(tex: Texture, planes: Plane[] | null, bag: Bag) {
    return bag.add(
      new MeshBasicMaterial({
        map: tex,
        transparent: true,
        depthWrite: false,
        toneMapped: false,
        clippingPlanes: planes,
      }),
    );
  }

  function put<M extends Material>(
    parent: Object3D,
    geo: BufferGeometry,
    mat: M,
    x = 0,
    y = 0,
    z = 0,
  ) {
    const mesh = new Mesh(geo, mat);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }

  function makeKit(d: VetoObsDesign): CardKit {
    const f = d.fontSize;
    const w = f * 10.1;
    const h = f * 2.05;
    const depth = Math.min(12, Math.max(5, h * 0.22));
    const bevel = Math.min(2.5, Math.max(1, h * 0.045));
    const c = cardShapes(w, h);
    const scoreH = h * 0.745;
    const scoreW = scoreH * (48 / 38);
    const s = scoreShapes(scoreW, scoreH, d.scoreRadius);
    const padL = f * 0.55;
    const padR = f * 1.35;
    const gap = f * 0.45;
    const nameW = Math.max(10, w - padL - padR - scoreW - gap);
    const labelH = h * 1.1;
    const g = <T extends BufferGeometry>(geo: T) => layoutBag.add(geo);
    const trimDepth = 1.2;
    return {
      w,
      h,
      body: g(slab(c.body, depth, bevel)),
      face: g(face(c.body, w, h)),
      trimTop: g(slab(c.trimTop, trimDepth, 0)),
      trimCorner: g(slab(c.trimCorner, trimDepth, 0)),
      trimBottom: g(slab(c.trimBottom, trimDepth, 0)),
      rim: g(slab(s.rim, 3, 0.6)),
      plate: g(slab(s.plate, 1.5, 0.4)),
      nameGeo: g(new PlaneGeometry(nameW, labelH)),
      scoreGeo: g(new PlaneGeometry(scoreW, scoreH)),
      glowGeo: g(new PlaneGeometry(w * 1.45, h * 2.1)),
      scoreX: -w / 2 + padL + scoreW / 2,
      nameX: -w / 2 + padL + scoreW + gap + nameW / 2,
      nameW,
      scoreW,
      scoreH,
      labelH,
    };
  }

  function buildCard(
    m: ReturnType<typeof makeMaterials>,
    name: LabelSpec,
    score: LabelSpec,
    planes: Plane[] | null,
    bag: Bag,
    tex: (spec: LabelSpec) => Texture = label,
  ) {
    const group = new Group();
    const glow = put(
      group,
      kit.glowGeo,
      bag.add(
        new MeshBasicMaterial({
          map: soft,
          color: 0x000000,
          transparent: true,
          opacity: 0.55,
          depthWrite: false,
          toneMapped: false,
          clippingPlanes: planes,
        }),
      ),
      0,
      -kit.h * 0.08,
      -18,
    );
    put(group, kit.body, m.body);
    // Inset the face slightly so the bevelled metal edge stays visible.
    const front = put(group, kit.face, m.face, 0, 0, 0.15);
    const inset = Math.min(2.5, Math.max(1, kit.h * 0.045)) * 2;
    front.scale.set(1 - inset / kit.w, 1 - inset / kit.h, 1);
    const trims = [
      put(group, kit.trimTop, m.trim, 0, 0, 1),
      put(group, kit.trimCorner, m.trim, 0, 0, 1),
    ];
    put(group, kit.trimBottom, m.bottom, 0, 0, 0.8);
    const rim = put(group, kit.rim, m.rim, kit.scoreX, 0, 3);
    put(group, kit.plate, m.plate, kit.scoreX, 0, 3.4);
    put(
      group,
      kit.nameGeo,
      labelMat(tex(name), planes, bag),
      kit.nameX,
      0,
      1.6,
    );
    const scoreMesh = put(
      group,
      kit.scoreGeo,
      labelMat(tex(score), planes, bag),
      kit.scoreX,
      0,
      4.4,
    );
    return { group, glow, trims, rim, score: scoreMesh };
  }

  function nameSpec(
    d: VetoObsDesign,
    text: string,
    c = d.nameColor,
    glow?: string,
  ): LabelSpec {
    return {
      text,
      width: kit.nameW,
      height: kit.labelH,
      size: d.fontSize,
      color: c,
      glow,
    };
  }
  function scoreSpec(
    d: VetoObsDesign,
    text: string,
    c = d.scoreColor,
    glow?: string,
  ): LabelSpec {
    return {
      text,
      width: kit.scoreW,
      height: kit.scoreH,
      size: d.fontSize * 1.2,
      color: c,
      glow,
      numeric: true,
    };
  }

  function clearPops() {
    for (const p of pops.values()) {
      fx.remove(p.group);
      p.bag.clear();
    }
    pops.clear();
  }

  function clearCards() {
    track.clear();
    cards = [];
    cardBag.clear();
    for (const t of labels.values()) t.dispose();
    labels.clear();
  }

  function rebuildLayout(d: VetoObsDesign) {
    clearPops();
    clearCards();
    rail.clear();
    layoutBag.clear();

    accent = color(d.accentColor);
    rimLight.color.copy(accent);

    const titleH = d.titleFontSize * 2.6;
    const titleW = Math.min(Math.max(d.titleFontSize * 13.5, 176), width * 0.5);
    const frameH = Math.max(d.barHeight, titleH + 12);
    const frameY = -height / 2 + frameH / 2;
    const tipW = (width * 112) / 1920;
    const left = -width / 2;
    const right = width / 2;

    rail.position.set(0, frameY, -28);
    rail.rotation.x = -0.2;

    const barA = color(d.barBgStart);
    const barB = color(d.barBgEnd);
    const titleBg = color(d.titleBg);
    const g = <T extends BufferGeometry>(geo: T) => layoutBag.add(geo);
    const mat = (p: ConstructorParameters<typeof MeshPhysicalMaterial>[0]) =>
      layoutBag.add(new MeshPhysicalMaterial(p));
    const glowMat = (c: Color, opacity: number) =>
      layoutBag.add(
        new MeshBasicMaterial({
          map: soft,
          color: c,
          transparent: true,
          opacity,
          depthWrite: false,
          toneMapped: false,
        }),
      );
    const extrude = (s: Shape, depth: number, bevel: number) =>
      g(slab(s, depth, bevel));

    const dark = mat({
      color: mix(barA, "#ffffff", 0.05),
      metalness: 0.6,
      roughness: 0.4,
    });
    const steel = mat({
      color: mix(barB, "#ffffff", 0.3),
      metalness: 0.85,
      roughness: 0.28,
    });
    const accentLit = mat({
      color: accent,
      emissive: accent,
      emissiveIntensity: 0.55,
      metalness: 0.25,
      roughness: 0.35,
      clearcoat: 0.3,
    });
    const accentDark = mat({
      color: mix(accent, "#000000", 0.62),
      emissive: accent,
      emissiveIntensity: 0.12,
      metalness: 0.6,
      roughness: 0.35,
    });

    // Bar
    const barH = (frameH * 74) / 96;
    const barY = frameH / 2 - (frameH * 12) / 96 - barH / 2;
    const bar = new Group();
    bar.position.y = barY;
    rail.add(bar);
    const bs = barShapes(width, barH);
    put(
      bar,
      g(new PlaneGeometry(width * 1.3, barH * 2.2)),
      glowMat(new Color(0), 0.6),
      0,
      -barH * 0.15,
      -24,
    );
    put(bar, extrude(bs.body, 18, 2), dark);
    const barTex = layoutBag.add(
      createPanelTexture(css(mix(barB, "#ffffff", 0.2)), css(barA), css(barB)),
    );
    put(
      bar,
      g(face(bs.panel, width, barH)),
      mat({
        map: barTex,
        roughnessMap: brushed,
        metalness: 0.35,
        roughness: 0.65,
        specularIntensity: 0.35,
        clearcoat: 0.1,
        clearcoatRoughness: 0.4,
      }),
      0,
      0,
      0.2,
    );
    put(bar, extrude(bs.lip, 1, 0), steel, 0, 0, 1);
    put(bar, extrude(bs.railBed, 4, 1), accentDark, 0, 0, 3);
    const railTex = layoutBag.add(
      createRailTexture(css(accent), css(mix(accent, "#000000", 0.55))),
    );
    railMat = mat({
      map: railTex,
      emissiveMap: railTex,
      emissive: 0xffffff,
      emissiveIntensity: 0.9,
      roughness: 0.3,
    });
    put(bar, g(face(bs.rail, width, barH)), railMat, 0, 0, 3.4);

    // Track
    L = { ...L, frameH, frameY, trackL: left + tipW, trackR: right - titleW };
    clip = [
      new Plane(new Vector3(1, 0, 0), -L.trackL),
      new Plane(new Vector3(-1, 0, 0), L.trackR),
    ];
    track = new Group();
    track.position.z = 22;
    rail.add(track);
    kit = makeKit(d);
    mats = makeMaterials(d, layoutBag, clip);

    // Tip
    const tipH = (frameH * 66) / 96;
    const tip = new Group();
    tip.position.set(
      left + tipW / 2,
      frameH / 2 - (frameH * 14) / 96 - tipH / 2,
      42,
    );
    rail.add(tip);
    const ts = tipShapes(tipW, tipH);
    put(
      tip,
      g(new PlaneGeometry(tipW * 1.6, tipH * 2)),
      glowMat(accent, 0.22),
      0,
      0,
      -10,
    );
    put(tip, extrude(ts.back, 10, 1.2), accentDark);
    put(tip, extrude(ts.blade, 6, 1), accentLit, 0, 0, 4);
    put(tip, extrude(ts.wedge, 12, 1.4), dark, 0, 0, 8);
    for (const groove of ts.grooves)
      put(tip, extrude(groove, 1, 0), steel, 0, 0, 8.6);

    // Title
    const title = new Group();
    title.position.set(right - titleW / 2, 0, 46);
    rail.add(title);
    const tt = titleShapes(titleW, titleH);
    put(
      title,
      g(new PlaneGeometry(titleW * 1.4, titleH * 2.2)),
      glowMat(accent, 0.2),
      0,
      0,
      -14,
    );
    put(title, extrude(tt.back, 14, 2), accentDark);
    put(title, extrude(tt.blade, 10, 1.2), accentLit, 0, 0, 3);
    put(title, extrude(tt.front, 8, 1.2), accentLit, 0, 0, 6);
    const titleTex = layoutBag.add(
      createPanelTexture(
        css(mix(titleBg, accent, 0.42)),
        css(mix(titleBg, accent, 0.1)),
        css(mix(titleBg, accent, 0.18)),
      ),
    );
    put(title, extrude(tt.inner, 2, 0.8), dark, 0, 0, 7.5);
    const innerFace = put(
      title,
      g(face(tt.inner, titleW, titleH)),
      mat({
        map: titleTex,
        roughnessMap: brushed,
        metalness: 0.35,
        roughness: 0.55,
        specularIntensity: 0.4,
        clearcoat: 0.15,
        clearcoatRoughness: 0.35,
      }),
      0,
      0,
      7.7,
    );
    innerFace.scale.set(0.996, 0.98, 1);
    put(title, extrude(tt.under, 2, 0.5), accentLit, 0, 0, 9);
    put(
      title,
      extrude(tt.top, 1, 0),
      mat({
        color: mix(accent, "#ffffff", 0.4),
        emissive: accent,
        emissiveIntensity: 0.6,
      }),
      0,
      0,
      8.4,
    );

    const titleLabelW = titleW * 0.8;
    const titleLabel = layoutBag.add(
      createLabelTexture({
        text: d.title,
        width: titleLabelW,
        height: titleH,
        size: d.titleFontSize,
        color: d.titleColor,
      }),
    );
    // Matches the 2D padding (12% right, 8% left in RTL).
    put(
      title,
      g(new PlaneGeometry(titleLabelW, titleH)),
      labelMat(titleLabel, null, layoutBag),
      -titleW * 0.02,
      0,
      10,
    );
  }

  function rebuildCards(s: VetoSceneState) {
    clearCards();

    const d = s.design;
    const n = s.items.length;
    const stride = kit.w + d.itemGap;
    const trackW = Math.max(1, L.trackR - L.trackL);
    const setLen = n * stride;
    const scrolling =
      n > 0 && ((preview && d.forceScroll) || setLen - d.itemGap > trackW + 1);
    const reps = scrolling ? Math.ceil((trackW + stride) / setLen) : 1;
    const loop = Math.max(1, reps * setLen);
    const groupW =
      Math.max(1, Math.ceil(trackW / Math.max(1, setLen))) * setLen;
    const speed =
      groupW / Math.max(8, groupW / Math.max(10, d.scrollSpeed || 55));
    L = { ...L, stride, scrolling, loop, speed };

    if (!n) {
      const w = Math.min(trackW, d.fontSize * 8);
      const tex = label({
        text: "لا يوجد فيتو",
        width: w,
        height: kit.labelH,
        size: d.fontSize * 0.85,
        color: "#ffffff",
      });
      put(
        track,
        cardBag.add(new PlaneGeometry(w, kit.labelH)),
        labelMat(tex, clip, cardBag),
        L.trackR - w / 2 - 16,
        0,
        0,
      );
    }

    for (let r = 0; r < (n ? reps : 0); r++) {
      s.items.forEach((item, i) => {
        const built = buildCard(
          mats,
          nameSpec(d, String(item.name)),
          scoreSpec(d, String(item.score)),
          clip,
          cardBag,
        );
        const group = new Group();
        group.add(built.group);
        track.add(group);
        cards.push({
          id: item.id,
          slot: r * n + i,
          group,
          body: built.group,
          trims: built.trims,
          rim: built.rim,
          score: built.score,
          glow: built.glow,
          item,
          flash: 0,
        });
      });
    }
  }

  function applyFlash(card: CardView, dir: 0 | 1 | -1) {
    if (card.flash === dir || !state) return;
    card.flash = dir;
    const d = state.design;
    const trim =
      dir === 1 ? mats.trimUp : dir === -1 ? mats.trimDown : mats.trim;
    for (const t of card.trims) t.material = trim;
    card.rim.material = dir ? trim : mats.rim;
    const ink = dir === 1 ? "#86efac" : dir === -1 ? "#fca5a5" : d.scoreColor;
    card.score.material.map = label(scoreSpec(d, String(card.item.score), ink));
    card.glow.material.color.set(
      dir === 1 ? UP : dir === -1 ? DOWN : "#000000",
    );
    card.glow.material.opacity = dir ? 0.7 : 0.55;
    card.glow.position.y = dir ? 0 : -kit.h * 0.08;
  }

  function spawnPop(pop: VetoScenePop, start: number) {
    if (!state) return;
    const d = state.design;
    const bag = new Bag();
    const up = pop.delta > 0;
    const tone = new Color(up ? UP : DOWN);
    const ink = up ? "#bbf7d0" : "#fecaca";
    const m = makeMaterials(d, bag, null);
    for (const lit of [m.trim, m.rim]) {
      lit.color.copy(tone);
      lit.emissive.copy(tone);
    }
    m.body.color.copy(mix(m.body.color, tone, 0.25));
    const delta = Math.trunc(pop.delta);
    const built = buildCard(
      m,
      nameSpec(d, pop.name, ink, css(tone)),
      scoreSpec(d, delta > 0 ? `+${delta}` : String(delta), ink, css(tone)),
      null,
      bag,
      (spec) => bag.add(createLabelTexture(spec)),
    );
    built.glow.material.color.copy(tone);
    built.glow.material.opacity = 0.4;
    built.glow.position.y = 0;

    const materials: Material[] = [];
    built.group.traverse((o) => {
      if (o instanceof Mesh) {
        const mat = o.material as Material;
        if (!materials.includes(mat)) {
          mat.userData.baseOpacity = mat.opacity;
          mat.transparent = true;
          materials.push(mat);
        }
      }
    });

    const group = new Group();
    const swing = new Group();
    swing.add(built.group);
    group.add(swing);
    group.visible = false;
    fx.add(group);

    const sparkMat = bag.add(
      new SpriteMaterial({
        map: dot,
        color: tone,
        transparent: true,
        depthWrite: false,
        toneMapped: false,
      }),
    );
    const sparks = Array.from({ length: 14 }, (_, i) => {
      const sprite = new Sprite(sparkMat);
      const size = kit.h * (0.08 + ((i * 37) % 7) / 70);
      sprite.scale.setScalar(size);
      sprite.position.set(
        (((i * 53) % 100) / 100 - 0.5) * kit.w,
        -kit.h * 0.3,
        10,
      );
      group.add(sprite);
      const a = (i / 14) * Math.PI;
      return {
        sprite,
        vx: Math.cos(a) * kit.h * 2.2,
        vy: (up ? 1 : 0.4) * Math.sin(a) * kit.h * 2.4 + kit.h * 0.6,
        vz: ((i % 3) - 1) * 30,
        life: 0.7 + (i % 4) * 0.12,
      };
    });
    for (const s of sparks)
      s.sprite.userData.origin = s.sprite.position.clone();
    pops.set(pop.key, {
      pop,
      start,
      group,
      swing,
      materials,
      bag,
      sparkMat,
      sparks,
    });
  }

  function syncState(s: VetoSceneState) {
    const now = performance.now();
    for (const id of s.entering)
      if (!enterStart.has(id)) enterStart.set(id, now);
    for (const id of enterStart.keys())
      if (!s.entering.has(id)) enterStart.delete(id);
    for (const id of s.flashes.keys())
      if (!flashStart.has(id)) flashStart.set(id, now);
    for (const id of flashStart.keys())
      if (!s.flashes.has(id)) flashStart.delete(id);
    for (const c of cards) applyFlash(c, s.flashes.get(c.id) ?? 0);

    const keys = new Set(s.pops.map((p) => p.key));
    for (const [k, p] of pops) {
      if (!keys.has(k)) {
        fx.remove(p.group);
        p.bag.clear();
        pops.delete(k);
      }
    }
    for (const k of popStarts.keys()) if (!keys.has(k)) popStarts.delete(k);
    for (const p of s.pops) {
      if (pops.has(p.key)) continue;
      const start = popStarts.get(p.key) ?? now;
      popStarts.set(p.key, start);
      spawnPop(p, start);
    }
  }

  function cardX(slot: number) {
    const base = L.trackR - kit.w / 2 - slot * L.stride;
    if (!L.scrolling) return base;
    const start = L.trackL - kit.w;
    return start + mod(base + offset - start, L.loop);
  }

  function pose(now: number) {
    if (!state) return;
    const d = state.design;
    const still = motion.matches;

    for (const c of cards) {
      const x = cardX(c.slot);
      c.group.position.x = x;
      c.group.visible = x + kit.w / 2 > L.trackL && x - kit.w / 2 < L.trackR;
      if (!c.group.visible) continue;

      let y = 0;
      let z = 0;
      let rx = 0;
      let s = 1;
      const entered = enterStart.get(c.id);
      if (entered !== undefined && !still) {
        const t = easeOut((now - entered) / ENTER_MS);
        y += (1 - t) * kit.h * 0.5;
        z += (1 - t) * 12;
        rx += (1 - t) * -1.1;
        s *= 0.85 + 0.15 * t;
      }
      const flashed = flashStart.get(c.id);
      let scoreScale = 1;
      if (flashed !== undefined && !still) {
        const t = (now - flashed) / 1000;
        const pulse = Math.sin(clamp01(t / 1.1) * Math.PI);
        z += pulse * 10;
        rx += pulse * (c.flash === 1 ? 0.12 : -0.12);
        scoreScale = 1 + pulse * 0.1;
      }
      c.body.position.set(0, y, z);
      c.body.rotation.x = rx;
      c.body.scale.setScalar(s);
      c.score.scale.setScalar(scoreScale);
    }

    // Slow light sweep across the metal every few seconds.
    const cycle = 9;
    const phase = (elapsed % cycle) / 3.2;
    if (!still && phase < 1) {
      sweep.position.set(
        -width / 2 - 200 + phase * (width + 400),
        L.frameY + L.frameH * 1.2,
        120,
      );
      sweep.distance = Math.max(360, width * 0.22);
      sweep.intensity = Math.sin(phase * Math.PI) * 0.8;
    } else {
      sweep.intensity = 0;
    }
    railMat.emissiveIntensity = still
      ? 0.9
      : 0.8 + Math.sin(elapsed * 1.6) * 0.12;

    const duration = Math.max(1200, d.riseDuration || 4200);
    const total = duration + RISE_HOLD;
    const baseY = -height / 2 + L.frameH + 8 + kit.h / 2;
    const riseEnd = preview
      ? VETO_PREVIEW_STAGE - kit.h
      : height - L.frameH + 24;

    for (const p of pops.values()) {
      const t = now - p.start - p.pop.delay;
      if (still || t < 0 || t > total) {
        p.group.visible = false;
        continue;
      }
      p.group.visible = true;
      const appear = easeOut(t / 450);
      const climb = clamp01((t - RISE_HOLD) / duration);
      const eased = climb * climb * (3 - 2 * climb) * 0.35 + climb * 0.65;
      const fade = climb > 0.82 ? 1 - (climb - 0.82) / 0.18 : 1;
      const alpha = clamp01(appear * fade);

      const life = t / total;
      const amp = (16 * Math.PI) / 180;
      const angle =
        -p.pop.swing *
        amp *
        Math.sin(life * Math.PI * 3.5) *
        Math.pow(1 - life, 1.6);
      const pivot = kit.h * 14;

      p.group.position.set(
        (p.pop.x / 100) * width,
        baseY - (1 - appear) * 14 + eased * riseEnd,
        80,
      );
      p.swing.position.set(
        Math.sin(angle) * pivot,
        pivot * (1 - Math.cos(angle)),
        0,
      );
      p.swing.rotation.set(
        (1 - appear) * -1.2 + Math.sin(life * Math.PI) * 0.12,
        p.pop.swing * Math.sin(life * Math.PI * 3.5) * 0.28 * (1 - life),
        angle,
      );
      p.swing.scale.setScalar(0.9 + appear * 0.1);
      for (const m of p.materials)
        m.opacity = (m.userData.baseOpacity as number) * alpha;
      p.sparkMat.opacity = clamp01(1 - t / 1000);

      const sec = t / 1000;
      for (const sp of p.sparks) {
        const k = sec / sp.life;
        sp.sprite.visible = k < 1;
        if (k >= 1) continue;
        const o = sp.sprite.userData.origin as Vector3;
        sp.sprite.position.set(
          o.x + sp.vx * sec,
          o.y + sp.vy * sec - 60 * sec * sec,
          o.z + sp.vz * sec,
        );
      }
    }
  }

  function render() {
    if (lost || disposed || !state) return;
    pose(performance.now());
    renderer.render(scene, camera);
  }

  function tick(now: number) {
    frame = requestAnimationFrame(tick);
    const dt = last ? Math.min((now - last) / 1000, 0.1) : 0;
    last = now;
    elapsed += dt;
    if (L.scrolling) offset = mod(offset + L.speed * dt, L.loop);
    render();
  }

  function stop() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    last = 0;
  }

  function sync() {
    if (lost || disposed) return;
    if (motion.matches || document.hidden) {
      stop();
      render();
      return;
    }
    if (!frame) frame = requestAnimationFrame(tick);
  }

  function update(next: VetoSceneState) {
    state = next;
    const lk = JSON.stringify([width, height, next.design]);
    const ik = JSON.stringify(next.items.map((i) => [i.id, i.name, i.score]));
    if (lk !== layoutKey) {
      layoutKey = lk;
      rebuildLayout(next.design);
      itemsKey = "";
    }
    if (ik !== itemsKey) {
      itemsKey = ik;
      rebuildCards(next);
    }
    syncState(next);
    if (!frame) render();
  }

  function resize() {
    width = Math.max(1, host.clientWidth);
    height = Math.max(1, host.clientHeight);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    // Keep the same shallow perspective on short preview canvases.
    const dist =
      Math.max(height, width * 0.5625) / 2 / Math.tan((22 * Math.PI) / 360);
    camera.fov = (2 * Math.atan(height / 2 / dist) * 180) / Math.PI;
    camera.position.set(0, 0, dist);
    camera.near = dist / 10;
    camera.far = dist * 3;
    camera.updateProjectionMatrix();
    if (state) update(state);
  }

  function isCardOnScreen(id: string) {
    return cards.some((c) => {
      if (c.id !== id) return false;
      const x = cardX(c.slot);
      return x + kit.w / 2 > L.trackL + 2 && x - kit.w / 2 < L.trackR - 2;
    });
  }

  const observer = new ResizeObserver(() => resize());
  const onContextLost = (e: Event) => {
    e.preventDefault();
    lost = true;
    stop();
    onFail();
  };
  resize();
  observer.observe(host);
  motion.addEventListener("change", sync);
  document.addEventListener("visibilitychange", sync);
  canvas.addEventListener("webglcontextlost", onContextLost);

  function dispose() {
    disposed = true;
    stop();
    observer.disconnect();
    motion.removeEventListener("change", sync);
    document.removeEventListener("visibilitychange", sync);
    canvas.removeEventListener("webglcontextlost", onContextLost);
    clearPops();
    clearCards();
    layoutBag.clear();
    shared.clear();
    env.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
  }

  return {
    update: (next: VetoSceneState) => {
      update(next);
      sync();
    },
    isCardOnScreen,
    dispose,
  };
}

export function useVetoObsScene(
  host: Ref<HTMLElement | null>,
  getState: () => VetoSceneState,
  preview: boolean,
  onReady: () => void,
  onFail: () => void,
) {
  let handle: ReturnType<typeof createScene> | undefined;
  let disposed = false;

  watch(getState, (next) => handle?.update(next), { deep: true });

  onMounted(async () => {
    const el = host.value;
    if (!el) return;
    let renderer: WebGLRenderer;
    try {
      renderer = new WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      onFail();
      return;
    }
    await loadVetoFont();
    if (disposed) {
      renderer.dispose();
      return;
    }
    try {
      handle = createScene(el, renderer, preview, onFail);
      handle.update(getState());
      onReady();
    } catch (error) {
      console.error(error);
      handle?.dispose();
      handle = undefined;
      renderer.domElement.remove();
      renderer.dispose();
      onFail();
    }
  });

  onBeforeUnmount(() => {
    disposed = true;
    handle?.dispose();
  });

  return {
    isCardOnScreen: (id: string) => handle?.isCardOnScreen(id) ?? false,
  };
}
