import {
  BoxGeometry,
  CanvasTexture,
  DirectionalLight,
  ExtrudeGeometry,
  Group,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  NeutralToneMapping,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  PointLight,
  Scene,
  Shape,
  ShapeGeometry,
  SRGBColorSpace,
  Texture,
  WebGLRenderer,
  type BufferGeometry,
  type Material,
} from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import logoUrl from "~/assets/images/qydha-logo.svg";
import homeUrl from "~/assets/images/home_page-portrait.jpeg";
import balootUrl from "~/assets/images/baloot_page-portrait.jpeg";
import subscriptionUrl from "~/assets/images/subscription_page-portrait.jpeg";
import {
  createBackCanvas,
  createFaceCanvas,
  createShadowCanvas,
  loadImage,
  type Suit,
} from "~/composables/heroCards/textures";

export type HeroScene = "cards" | "phones";

const CARD_W = 2.5;
const CARD_H = 3.5;
const CARD_R = 0.2;
const CARD_D = 0.035;

const SCREEN_W = 2.3;
const SCREEN_H = (SCREEN_W * 2532) / 1170;
const PHONE_W = SCREEN_W + 0.22;
const PHONE_H = SCREEN_H + 0.22;
const PHONE_D = 0.2;

interface Pose {
  x: number;
  y: number;
  z: number;
  rz: number;
  ry: number;
  rx: number;
  scale: number;
}

interface CardSpec extends Pose {
  rank: string;
  suit: Suit;
}

interface Item {
  group: Group;
  spec: Pose;
  phase: number;
  delay: number;
}

// Five cards fanned from a shared pivot, plus two loose cards showing their backs.
function fanCard(
  rank: string,
  suit: Suit,
  index: number,
  count: number,
): CardSpec {
  const t = index / (count - 1) - 0.5;
  const angle = -t * 1.35;
  const radius = 2.7;
  return {
    rank,
    suit,
    x: -Math.sin(angle) * radius,
    y: Math.cos(angle) * radius - 2.3,
    z: index * 0.22 - 0.4,
    rz: angle,
    ry: 0.08 + t * 0.12,
    rx: -0.04,
    scale: 1,
  };
}

const CARDS: CardSpec[] = [
  fanCard("10", "clubs", 0, 5),
  fanCard("9", "spades", 1, 5),
  fanCard("K", "diamonds", 2, 5),
  fanCard("J", "hearts", 3, 5),
  fanCard("A", "spades", 4, 5),
  {
    rank: "Q",
    suit: "hearts",
    x: -2.3,
    y: -1.45,
    z: 1.3,
    rz: 0.38,
    ry: Math.PI - 0.4,
    rx: 0.15,
    scale: 0.68,
  },
  {
    rank: "8",
    suit: "diamonds",
    x: 2.25,
    y: -1.95,
    z: 1.4,
    rz: -0.4,
    ry: Math.PI - 0.45,
    rx: 0.1,
    scale: 0.58,
  },
];

const PHONES: (Pose & { src: string })[] = [
  {
    src: homeUrl,
    x: 0,
    y: -0.2,
    z: 0.9,
    rz: 0,
    ry: -0.12,
    rx: -0.04,
    scale: 1.08,
  },
  {
    src: balootUrl,
    x: 2.55,
    y: -0.45,
    z: -0.7,
    rz: -0.12,
    ry: -0.4,
    rx: -0.02,
    scale: 0.88,
  },
  {
    src: subscriptionUrl,
    x: -2.45,
    y: -0.45,
    z: -0.7,
    rz: 0.12,
    ry: 0.05,
    rx: -0.02,
    scale: 0.88,
  },
];

function roundedShape(width: number, height: number, r: number) {
  const w = width / 2;
  const h = height / 2;
  const s = new Shape();
  s.moveTo(-w + r, -h);
  s.lineTo(w - r, -h);
  s.quadraticCurveTo(w, -h, w, -h + r);
  s.lineTo(w, h - r);
  s.quadraticCurveTo(w, h, w - r, h);
  s.lineTo(-w + r, h);
  s.quadraticCurveTo(-w, h, -w, h - r);
  s.lineTo(-w, -h + r);
  s.quadraticCurveTo(-w, -h, -w + r, -h);
  return s;
}

function faceGeometry(shape: Shape, width: number, height: number) {
  const geo = new ShapeGeometry(shape, 12);
  const pos = geo.attributes.position!;
  const uv = geo.attributes.uv!;
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, pos.getX(i) / width + 0.5, pos.getY(i) / height + 0.5);
  }
  uv.needsUpdate = true;
  return geo;
}

const easeOut = (t: number) => 1 - Math.pow(1 - t, 4);
const easeIn = (t: number) => t * t * t;
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));

interface SceneHandle {
  dispose: () => void;
  setScene: (scene: HeroScene) => void;
  setTheme: (dark: boolean) => void;
}

export function useHeroCardsScene(
  host: Ref<HTMLElement | null>,
  mode: Ref<HeroScene>,
  dark: Ref<boolean>,
  onReady: () => void,
  onFail: () => void,
) {
  let handle: SceneHandle | undefined;
  let disposed = false;

  watch(mode, (value) => handle?.setScene(value));
  watch(dark, (value) => handle?.setTheme(value));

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

    const logo = await loadImage(logoUrl);
    if (disposed) {
      renderer.dispose();
      return;
    }

    try {
      handle = startScene(el, renderer, logo, dark.value, onReady, onFail);
      if (mode.value !== "cards") handle.setScene(mode.value);
    } catch {
      renderer.domElement.remove();
      renderer.dispose();
      onFail();
    }
  });

  onBeforeUnmount(() => {
    disposed = true;
    handle?.dispose();
  });
}

function startScene(
  el: HTMLElement,
  renderer: WebGLRenderer,
  logo: HTMLImageElement | undefined,
  initialDark: boolean,
  onReady: () => void,
  onFail: () => void,
): SceneHandle {
  const isSmall = window.matchMedia("(max-width: 1023px)").matches;
  renderer.setPixelRatio(
    Math.min(window.devicePixelRatio, isSmall ? 1.5 : 1.75),
  );
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = NeutralToneMapping;
  renderer.setClearColor(0x000000, 0);

  const canvas = renderer.domElement;
  canvas.style.display = "block";
  canvas.style.width = "100%";
  canvas.style.height = "100%";
  el.appendChild(canvas);

  const scene = new Scene();
  const camera = new PerspectiveCamera(32, 1, 0.1, 100);

  const pmrem = new PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const envTarget = pmrem.fromScene(room, 0.04);
  scene.environment = envTarget.texture;
  room.dispose();
  pmrem.dispose();

  const hemi = new HemisphereLight(0xdfe3ff, 0x2a1a40, 0.7);
  scene.add(hemi);
  const key = new DirectionalLight(0xfff1dc, 2.3);
  key.position.set(5, 6, 7);
  scene.add(key);
  const rim = new DirectionalLight(0xff6a1f, 3.4);
  rim.position.set(-6, 3, -3);
  scene.add(rim);
  const warm = new PointLight(0xf59e0b, 8, 14, 1.6);
  warm.position.set(-4.5, -3, 4);
  scene.add(warm);
  const plum = new PointLight(0xb04a9a, 10, 14, 1.6);
  plum.position.set(4.5, -1, 3);
  scene.add(plum);

  const geometries: BufferGeometry[] = [];
  const materials: Material[] = [];
  const textures: Texture[] = [];
  const anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  const geo = <T extends BufferGeometry>(g: T) => (geometries.push(g), g);
  const mat = <T extends Material>(m: T) => (materials.push(m), m);
  const tex = <T extends Texture>(t: T) => {
    t.colorSpace = SRGBColorSpace;
    t.anisotropy = anisotropy;
    textures.push(t);
    return t;
  };

  const root = new Group();
  root.position.y = 0.25;
  scene.add(root);

  const shadowMat = mat(
    new MeshBasicMaterial({
      map: tex(new CanvasTexture(createShadowCanvas())),
      transparent: true,
      depthWrite: false,
    }),
  );
  const shadow = new Mesh(geo(new PlaneGeometry(8, 2.2)), shadowMat);
  shadow.position.set(0, -3.2, -0.8);
  root.add(shadow);

  // Cards
  const cardGroup = new Group();
  root.add(cardGroup);
  const shape = roundedShape(CARD_W, CARD_H, CARD_R);
  const bodyGeo = geo(
    new ExtrudeGeometry(shape, {
      depth: CARD_D,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.008,
      bevelSegments: 2,
      curveSegments: 10,
    }),
  );
  bodyGeo.translate(0, 0, -CARD_D / 2);
  const faceGeo = geo(faceGeometry(shape, CARD_W, CARD_H));

  const edgeMat = mat(
    new MeshStandardMaterial({
      color: 0xff7a1a,
      roughness: 0.35,
      metalness: 0.35,
    }),
  );
  const backMat = mat(
    new MeshPhysicalMaterial({
      map: tex(new CanvasTexture(createBackCanvas(logo))),
      roughness: 0.42,
      clearcoat: 0.4,
      clearcoatRoughness: 0.35,
    }),
  );

  const faceOffset = CARD_D / 2 + 0.01;
  const cards: Item[] = CARDS.map((spec, i) => {
    const group = new Group();
    group.add(new Mesh(bodyGeo, edgeMat));
    const faceMat = mat(
      new MeshPhysicalMaterial({
        map: tex(new CanvasTexture(createFaceCanvas(spec.rank, spec.suit))),
        roughness: 0.5,
        clearcoat: 0.25,
        clearcoatRoughness: 0.4,
      }),
    );
    const front = new Mesh(faceGeo, faceMat);
    front.position.z = faceOffset;
    const back = new Mesh(faceGeo, backMat);
    back.position.z = -faceOffset;
    back.rotation.y = Math.PI;
    group.add(front, back);
    group.scale.setScalar(spec.scale);
    cardGroup.add(group);
    return { group, spec, phase: i * 1.37, delay: i * 0.09 };
  });

  // Phones, built on first request
  const phoneGroup = new Group();
  phoneGroup.visible = false;
  root.add(phoneGroup);
  let phones: Item[] = [];
  let phonesLoading: Promise<void> | undefined;
  let isDark = initialDark;
  const frameMat = mat(
    new MeshStandardMaterial({
      color: 0x2a2f55,
      roughness: 0.28,
      metalness: 0.85,
    }),
  );

  const buildPhones = async () => {
    const images = await Promise.all(PHONES.map((p) => loadImage(p.src)));
    if (disposed) return;

    const bodyShape = roundedShape(PHONE_W, PHONE_H, 0.38);
    const phoneGeo = geo(
      new ExtrudeGeometry(bodyShape, {
        depth: PHONE_D,
        bevelEnabled: true,
        bevelThickness: 0.05,
        bevelSize: 0.05,
        bevelSegments: 4,
        curveSegments: 14,
      }),
    );
    phoneGeo.translate(0, 0, -PHONE_D / 2);
    const front = PHONE_D / 2 + 0.05;

    const bezelGeo = geo(
      faceGeometry(
        roundedShape(PHONE_W - 0.04, PHONE_H - 0.04, 0.36),
        PHONE_W,
        PHONE_H,
      ),
    );
    const bezelMat = mat(
      new MeshStandardMaterial({
        color: 0x0b0c18,
        roughness: 0.25,
        metalness: 0.2,
      }),
    );
    const screenGeo = geo(
      faceGeometry(roundedShape(SCREEN_W, SCREEN_H, 0.28), SCREEN_W, SCREEN_H),
    );
    const islandGeo = geo(
      faceGeometry(roundedShape(0.62, 0.17, 0.085), 0.62, 0.17),
    );
    const islandMat = mat(new MeshBasicMaterial({ color: 0x050509 }));
    const buttonGeo = geo(new BoxGeometry(0.06, 0.5, 0.08));
    const backGeo = geo(
      faceGeometry(
        roundedShape(PHONE_W - 0.04, PHONE_H - 0.04, 0.36),
        PHONE_W,
        PHONE_H,
      ),
    );
    const backPlate = mat(
      new MeshPhysicalMaterial({
        color: 0x1d2145,
        roughness: 0.35,
        metalness: 0.3,
        clearcoat: 0.6,
      }),
    );

    phones = PHONES.map((spec, i) => {
      const group = new Group();
      group.add(new Mesh(phoneGeo, frameMat));

      const bezel = new Mesh(bezelGeo, bezelMat);
      bezel.position.z = front + 0.002;
      const plate = new Mesh(backGeo, backPlate);
      plate.position.z = -front - 0.002;
      plate.rotation.y = Math.PI;

      const image = images[i];
      const screenMap = image ? tex(new Texture(image)) : null;
      if (screenMap) screenMap.needsUpdate = true;
      const screen = new Mesh(
        screenGeo,
        mat(
          new MeshBasicMaterial({
            map: screenMap,
            color: screenMap ? 0xffffff : 0x1d2145,
            toneMapped: false,
          }),
        ),
      );
      screen.position.z = front + 0.004;

      const island = new Mesh(islandGeo, islandMat);
      island.position.set(0, SCREEN_H / 2 - 0.17, front + 0.006);

      const button = new Mesh(buttonGeo, frameMat);
      button.position.set(PHONE_W / 2 + 0.05, 0.9, 0);
      const volume = new Mesh(buttonGeo, frameMat);
      volume.position.set(-PHONE_W / 2 - 0.05, 1.1, 0);

      group.add(bezel, plate, screen, island, button, volume);
      group.scale.setScalar(spec.scale);
      phoneGroup.add(group);
      return { group, spec, phase: i * 2.1, delay: i * 0.1 };
    });
  };

  const applyTheme = (dark: boolean) => {
    isDark = dark;
    renderer.toneMappingExposure = dark ? 1.05 : 1.0;
    scene.environmentIntensity = dark ? 0.35 : 0.55;
    hemi.intensity = dark ? 0.7 : 1.1;
    hemi.groundColor.set(dark ? 0x2a1a40 : 0xc9b8d8);
    key.intensity = dark ? 2.3 : 2.0;
    rim.intensity = dark ? 3.4 : 2.2;
    warm.intensity = dark ? 8 : 5;
    plum.intensity = dark ? 10 : 6;
    shadowMat.opacity = dark ? 0.6 : 0.18;
    edgeMat.color.set(dark ? 0xff7a1a : 0x2a2f5c);
    edgeMat.metalness = dark ? 0.35 : 0.1;
    frameMat.color.set(dark ? 0x3a4078 : 0x2a2f55);
  };
  applyTheme(isDark);

  let disposed = false;
  let active: HeroScene = "cards";
  let requested: HeroScene = "cards";
  // swap runs 0..1: the first half hides the old group, the second reveals the new one.
  let swap = 1;
  let entranceStart = 0;

  const groupFor = (s: HeroScene) => (s === "cards" ? cardGroup : phoneGroup);
  const itemsFor = (s: HeroScene) => (s === "cards" ? cards : phones);

  const poseItems = (
    items: Item[],
    time: number,
    entrance: number,
    amount: number,
  ) => {
    for (const { group, spec, phase, delay } of items) {
      const e = easeOut(clamp01((entrance - delay) / 1.1));
      const float = Math.sin(time * 0.8 + phase);
      const sway = Math.sin(time * 0.55 + phase * 0.7);
      group.position.set(
        spec.x * e,
        -1.2 + (spec.y + 1.2) * e + float * 0.07 * e * amount,
        spec.z * e + (1 - e) * delay * 0.4,
      );
      group.rotation.set(
        spec.rx * e + sway * 0.03 * e * amount,
        spec.ry * e + (1 - e) * Math.PI * 0.9 + sway * 0.06 * e * amount,
        spec.rz * e + float * 0.015 * e * amount,
      );
    }
  };

  const pose = (time: number) => {
    const group = groupFor(active);
    if (swap < 0.5) {
      const t = easeIn(swap / 0.5);
      group.scale.setScalar(1 - t * 0.6);
      group.rotation.y = t * Math.PI * 0.6;
      group.position.y = -t * 0.8;
    } else {
      const t = easeOut((swap - 0.5) / 0.5);
      group.scale.setScalar(0.4 + t * 0.6);
      group.rotation.y = -(1 - t) * Math.PI * 0.6;
      group.position.y = -(1 - t) * 0.8;
    }
    poseItems(
      itemsFor(active),
      time,
      time - entranceStart,
      active === "cards" ? 1 : 0.8,
    );
  };

  const show = (next: HeroScene) => {
    const prev = groupFor(active);
    prev.visible = false;
    prev.scale.setScalar(1);
    prev.rotation.y = 0;
    prev.position.y = 0;
    active = next;
    groupFor(next).visible = true;
  };

  const resize = () => {
    const width = el.clientWidth || 1;
    const height = el.clientHeight || 1;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    const halfFov = (camera.fov * Math.PI) / 360;
    const fitH = 7.8 / 2 / Math.tan(halfFov);
    const fitW = 8.8 / 2 / (Math.tan(halfFov) * camera.aspect);
    camera.position.set(0, 0, Math.max(fitH, fitW));
    camera.updateProjectionMatrix();
  };

  const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  const finePointer = window.matchMedia(
    "(hover: hover) and (pointer: fine)",
  ).matches;
  const pointer = { x: 0, y: 0 };
  let frame = 0;
  let visible = true;
  let elapsed = 0;
  let last = 0;
  let lost = false;

  const renderStill = () => {
    if (lost) return;
    swap = 1;
    if (active !== requested && (requested === "cards" || phones.length))
      show(requested);
    const group = groupFor(active);
    group.scale.setScalar(1);
    group.rotation.y = 0;
    group.position.y = 0;
    poseItems(itemsFor(active), 0, 10, 0);
    root.rotation.set(0.1, 0.22, 0);
    renderer.render(scene, camera);
  };

  const tick = (now: number) => {
    frame = requestAnimationFrame(tick);
    const dt = last ? Math.min((now - last) / 1000, 0.05) : 0;
    last = now;
    elapsed += dt;

    if (swap < 1) {
      const before = swap;
      swap = Math.min(1, swap + dt / 0.9);
      if (before < 0.5 && swap >= 0.5) {
        show(requested);
        entranceStart = elapsed - 0.55;
      }
    } else if (
      requested !== active &&
      (requested === "cards" || phones.length)
    ) {
      swap = 0;
    }

    pose(elapsed);
    const damp = 1 - Math.pow(0.002, dt);
    const targetY = 0.22 + pointer.x * 0.28 + Math.sin(elapsed * 0.3) * 0.08;
    const targetX = 0.1 + pointer.y * 0.16;
    root.rotation.y += (targetY - root.rotation.y) * damp;
    root.rotation.x += (targetX - root.rotation.x) * damp;
    renderer.render(scene, camera);
  };

  const stop = () => {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    last = 0;
  };

  const sync = () => {
    if (lost) return;
    if (motionQuery.matches) {
      stop();
      renderStill();
      return;
    }
    if (visible && !document.hidden) {
      if (!frame) frame = requestAnimationFrame(tick);
    } else {
      stop();
    }
  };

  const refresh = () => {
    if (lost || disposed) return;
    if (motionQuery.matches) renderStill();
    else if (!frame) renderer.render(scene, camera);
  };

  const setScene = (next: HeroScene) => {
    requested = next;
    if (next === "phones" && !phonesLoading) {
      phonesLoading = buildPhones().then(refresh);
    }
    refresh();
  };

  const setTheme = (dark: boolean) => {
    applyTheme(dark);
    refresh();
  };

  const onPointerMove = (event: PointerEvent) => {
    const rect = el.getBoundingClientRect();
    pointer.x = Math.max(
      -1,
      Math.min(1, ((event.clientX - rect.left) / rect.width - 0.5) * 2),
    );
    pointer.y = Math.max(
      -1,
      Math.min(1, ((event.clientY - rect.top) / rect.height - 0.5) * 2),
    );
  };
  const onPointerLeave = () => {
    pointer.x = 0;
    pointer.y = 0;
  };
  const pointerTarget = el.closest("section") ?? el;

  const resizeObserver = new ResizeObserver(() => {
    resize();
    if (!frame && !lost) renderer.render(scene, camera);
  });
  const intersection = new IntersectionObserver(([entry]) => {
    visible = entry?.isIntersecting ?? true;
    sync();
  });

  const onContextLost = (event: Event) => {
    event.preventDefault();
    lost = true;
    stop();
    onFail();
  };

  resize();
  root.rotation.set(0.1, 0.22, 0);
  if (motionQuery.matches) renderStill();
  else {
    pose(0);
    renderer.render(scene, camera);
  }
  sync();
  onReady();

  resizeObserver.observe(el);
  intersection.observe(el);
  motionQuery.addEventListener("change", sync);
  document.addEventListener("visibilitychange", sync);
  canvas.addEventListener("webglcontextlost", onContextLost);
  if (finePointer) {
    pointerTarget.addEventListener(
      "pointermove",
      onPointerMove as EventListener,
    );
    pointerTarget.addEventListener("pointerleave", onPointerLeave);
  }

  const dispose = () => {
    disposed = true;
    stop();
    resizeObserver.disconnect();
    intersection.disconnect();
    motionQuery.removeEventListener("change", sync);
    document.removeEventListener("visibilitychange", sync);
    canvas.removeEventListener("webglcontextlost", onContextLost);
    pointerTarget.removeEventListener(
      "pointermove",
      onPointerMove as EventListener,
    );
    pointerTarget.removeEventListener("pointerleave", onPointerLeave);
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
    envTarget.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
  };

  return { dispose, setScene, setTheme };
}
