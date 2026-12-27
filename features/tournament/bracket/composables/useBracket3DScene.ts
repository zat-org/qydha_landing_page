import {
  AmbientLight,
  BoxGeometry,
  Color,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  Fog,
  Group,
  HemisphereLight,
  InstancedMesh,
  MOUSE,
  MathUtils,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Quaternion,
  Raycaster,
  RepeatWrapping,
  RingGeometry,
  Scene,
  SphereGeometry,
  Spherical,
  TOUCH,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";
import type { BufferGeometry, Material, Object3D, Texture } from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import type {
  Bracket3DLayout,
  Bracket3DNode,
  Bracket3DStage,
} from "~/features/tournament/bracket/utils/bracket3dLayout";
import {
  STATE_COLORS,
  TEAM_COLORS,
  createFeltTexture,
  createFloorTexture,
  createLogoTexture,
  createSaduTexture,
  createSakkaTexture,
  createShemaghTexture,
  createStageLabelTexture,
  createStatusTexture,
  createTableNumberTexture,
  createTeamScoreTexture,
  loadLogoImage,
  type Bracket3DTableData,
} from "~/features/tournament/bracket/utils/bracket3dTextures";
import {
  createHeadModels,
  createPropModels,
  createSeatedPlayerModels,
  createStandingPlayerModels,
  createTableModels,
} from "~/features/tournament/bracket/utils/bracket3dModels";

const FOV = 45;
const OVERVIEW_AZIMUTH = MathUtils.degToRad(12);
const OVERVIEW_POLAR = MathUtils.degToRad(48);
const FLIGHT_MIN_MS = 550;
const FLIGHT_MAX_MS = 1100;
const FADE_MS = 420;
const ENTER_MS = 520;
const SELECT_MS = 260;
const CLICK_TOLERANCE = 6;

const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

export type Bracket3DDragMode = "pan" | "rotate";

type Palette = {
  background: string;
  floor: string;
  floorLine: string;
  wall: string;
  trim: string;
  frame: string;
  stage: string;
  stageTop: string;
  light: number;
};

const LIGHT: Palette = {
  background: "#f1e8d8",
  floor: "#e2d3ba",
  floorLine: "#d6c4a7",
  wall: "#eadcc4",
  trim: "#c9ad84",
  frame: "#fffaf0",
  stage: "#8a5c3a",
  stageTop: "#b08458",
  light: 1.25,
};

const DARK: Palette = {
  background: "#120e0b",
  floor: "#231c16",
  floorLine: "#2e251e",
  wall: "#2c231c",
  trim: "#4a3a2c",
  frame: "#3d3127",
  stage: "#4a3323",
  stageTop: "#6e4d33",
  light: 1,
};

export function isWebGLAvailable() {
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2") ?? canvas.getContext("webgl");
    if (!gl) return false;
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return true;
  } catch {
    return false;
  }
}

type Label = Mesh<PlaneGeometry, MeshBasicMaterial>;

type TableView = {
  node: Bracket3DNode;
  index: number;
  number: Label;
  sakka: Label;
  status: Label;
  usScore: Label;
  themScore: Label;
  keys: Record<string, string>;
};

const SEAT_TURN = Math.PI / 4;
const SEAT_RADIUS = 1.35;
const SEATS: { side: "us" | "them"; angle: number }[] = [
  { side: "us", angle: SEAT_TURN },
  { side: "them", angle: SEAT_TURN + Math.PI / 2 },
  { side: "us", angle: SEAT_TURN + Math.PI },
  { side: "them", angle: SEAT_TURN + (Math.PI * 3) / 2 },
];

const BOARD = { x: 0.45, z: -2.1, turn: 0.2, width: 3.2, bottom: 2.1 };
const BACK_LOGO_SIZE = 7;

function hallFrame(layout: Bracket3DLayout) {
  const b = layout.bounds;
  const stage = layout.stages[0]!;
  const stageW = b.maxX - b.minX;
  const stageD = b.maxZ - b.minZ;
  let width = stageW + 12;
  let depth = stageD + 12;
  if (layout.shape === "square") width = depth = Math.max(width, depth);
  const logoY = stage.y + (stage.isFinal ? 11.5 : 8);
  return {
    width,
    depth,
    back: -depth / 2,
    front: depth / 2,
    logoY,
    height: Math.max(logoY + BACK_LOGO_SIZE / 2 + 3, 16),
  };
}
const BOARD_TOP = BOARD.bottom + BOARD.width / 4 + (BOARD.width * 112) / 1024;

export function createBracket3DScene(
  host: HTMLElement,
  options: {
    logoSrc: string;
    onTableClick: (matchId: string | null) => void;
    onContextLost: () => void;
  },
) {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  const renderer = new WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  const canvas = renderer.domElement;
  canvas.style.display = "block";
  canvas.style.cursor = "grab";
  canvas.style.outline = "none";
  canvas.tabIndex = 0;
  canvas.setAttribute("aria-label", "قاعة البطولة ثلاثية الأبعاد");
  host.appendChild(canvas);

  // Holds the previous frame so a new layout can crossfade in.
  const fade = document.createElement("canvas");
  Object.assign(fade.style, {
    position: "absolute",
    inset: "0",
    width: "100%",
    height: "100%",
    pointerEvents: "none",
    opacity: "0",
  });
  fade.setAttribute("aria-hidden", "true");
  host.appendChild(fade);
  const fadeCtx = fade.getContext("2d");
  let fadeAnimation: Animation | null = null;

  const scene = new Scene();
  const camera = new PerspectiveCamera(FOV, 1, 0.1, 2000);
  camera.position.set(0, 20, 40);

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = !reducedMotion.matches;
  controls.dampingFactor = 0.09;
  controls.rotateSpeed = 0.55;
  controls.panSpeed = 1.1;
  controls.screenSpacePanning = false;
  controls.zoomToCursor = true;
  controls.minDistance = 3;
  controls.minAzimuthAngle = MathUtils.degToRad(-70);
  controls.maxAzimuthAngle = MathUtils.degToRad(70);
  controls.minPolarAngle = MathUtils.degToRad(18);
  controls.maxPolarAngle = MathUtils.degToRad(80);
  controls.keyPanSpeed = 24;
  controls.listenToKeyEvents(canvas);

  function setDragMode(mode: Bracket3DDragMode) {
    const pan = mode === "pan";
    controls.mouseButtons = {
      LEFT: pan ? MOUSE.PAN : MOUSE.ROTATE,
      MIDDLE: MOUSE.DOLLY,
      RIGHT: pan ? MOUSE.ROTATE : MOUSE.PAN,
    };
    controls.touches = {
      ONE: pan ? TOUCH.PAN : TOUCH.ROTATE,
      TWO: pan ? TOUCH.DOLLY_ROTATE : TOUCH.DOLLY_PAN,
    };
  }
  setDragMode("pan");

  const ambient = new AmbientLight(0xffffff, 0.9);
  const hemi = new HemisphereLight(0xfff4e0, 0x3a2a1c, 1.1);
  const keyLight = new DirectionalLight(0xfff1dc, 1.8);
  keyLight.position.set(0.5, 1, 0.7);
  const rimLight = new DirectionalLight(0xffc46b, 0.7);
  rimLight.position.set(-0.7, 0.6, -0.6);
  scene.add(ambient, hemi, keyLight, rimLight);

  // Shared resources live for the whole scene.
  const shared: { dispose: () => void }[] = [];
  const keep = <T extends { dispose: () => void }>(item: T) => {
    shared.push(item);
    return item;
  };
  const keepAll = <T extends Record<string, BufferGeometry>>(models: T) => {
    for (const g of Object.values(models)) keep(g);
    return models;
  };
  const standard = (color: string, roughness = 0.7, metalness = 0) =>
    keep(new MeshStandardMaterial({ color, roughness, metalness }));

  const geo = {
    box: keep(new BoxGeometry(1, 1, 1)),
    cylinder: keep(new CylinderGeometry(0.5, 0.5, 1, 16)),
    disc: keep(new CylinderGeometry(0.5, 0.5, 1, 64)),
    sphere: keep(new SphereGeometry(0.5, 16, 12)),
    plane: keep(new PlaneGeometry(1, 1)),
    ring: keep(new RingGeometry(2.0, 2.15, 64)),
  };
  const tableGeo = keepAll(createTableModels());
  const seatedGeo = keepAll(createSeatedPlayerModels());
  const standingGeo = keepAll(createStandingPlayerModels());
  const headGeo = keepAll(createHeadModels());
  const propGeo = keepAll(createPropModels());

  const saduTex = keep(createSaduTexture());
  const shemaghTex = keep(createShemaghTexture());

  const mat = {
    wood: standard("#4e3020", 0.5),
    woodLight: standard("#8b5a36", 0.6),
    gold: standard("#d9a441", 0.35, 0.55),
    dark: standard("#1f1b18", 0.6),
    skin: standard("#c8956a", 0.7),
    beard: standard("#2a1d16", 0.9),
    thobe: standard("#f7f5ef", 0.85),
    cloth: standard("#ffffff", 0.8),
    shemagh: standard("#ffffff", 0.85),
    ghutra: standard("#fbfbf8", 0.85),
    agal: standard("#111111", 0.6),
    card: standard("#fafaf9", 0.5),
    cardBack: standard("#9f1d2c", 0.5),
    sand: standard("#e7b45a", 0.6),
    state: standard("#ffffff", 0.5),
    rug: standard("#ffffff", 0.95),
    stage: standard("#8a5c3a", 0.8),
    stageTop: standard("#b08458", 0.8),
    finalStage: standard("#0f5132", 0.6),
    carpet: standard("#7a1f1f", 0.9),
    wall: standard("#d8b98e", 0.95),
    trim: standard("#c9ad84", 0.9),
    frame: standard("#fffaf0", 0.9),
    floor: standard("#ffffff", 0.85),
    live: standard("#22c55e", 0.4),
    pause: standard("#8b5cf6", 0.5),
  };
  mat.pause.emissive.set("#4c1d95");
  mat.rug.map = saduTex;
  mat.cloth.side = DoubleSide;
  mat.shemagh.map = shemaghTex;
  mat.shemagh.side = DoubleSide;
  mat.ghutra.side = DoubleSide;
  mat.live.emissive.set("#14532d");

  const feltMat = standard("#ffffff", 0.95);
  const finalFeltMat = standard("#ffffff", 0.95);
  feltMat.map = keep(createFeltTexture(null, "#1d6b4a"));
  finalFeltMat.map = keep(createFeltTexture(null, "#7a1f2b"));
  const logoMat = keep(new MeshBasicMaterial({ transparent: true, depthWrite: false }));
  let logoRatio = 106 / 81;
  let logoReady = false;
  let brandImage: HTMLImageElement | null = null;
  let wallLogoSrc: string | null = null;
  let wallLogoRequest = 0;

  const lampMat = keep(new MeshBasicMaterial({ color: "#ffe7b0" }));
  const selectMat = keep(new MeshBasicMaterial({ color: "#fbbf24", side: DoubleSide, transparent: true, depthWrite: false }));

  let palette = LIGHT;
  let layout: Bracket3DLayout | null = null;
  let world: Group | null = null;
  let owned: { dispose: () => void }[] = [];
  const tables = new Map<string, TableView>();
  let data = new Map<string, Bracket3DTableData>();
  let parts: Record<string, InstancedMesh> | null = null;
  let liveTables: TableView[] = [];
  let selector: Mesh | null = null;
  let selectedId: string | null = null;
  const textureCache = new Map<string, Texture>();

  let width = 1;
  let height = 1;
  let frame = 0;
  let disposed = false;
  let flight: {
    start: number;
    duration: number;
    fromTarget: Vector3;
    toTarget: Vector3;
    from: Spherical;
    to: Spherical;
  } | null = null;
  const flightOffset = new Spherical();
  const flightVector = new Vector3();
  let tableLayer: Group | null = null;
  let entering: number | null = null;
  let selecting: { start: number; scale: number; from: number; to: number } | null = null;

  const animating = () => liveTables.length > 0 && !reducedMotion.matches && !document.hidden;

  function requestRender() {
    if (frame || disposed) return;
    frame = requestAnimationFrame(tick);
  }

  const panLimits = { minX: 0, maxX: 0, minZ: 0, maxZ: 0, maxY: 0 };

  function updatePanLimits(next: Bracket3DLayout) {
    const xs = next.nodes.map((n) => n.x);
    const zs = next.nodes.map((n) => n.z);
    const center = overviewTarget();
    // Keep the camera over the tables, with room for the focus offsets.
    panLimits.minX = Math.min(...xs, center.x) - 4;
    panLimits.maxX = Math.max(...xs, center.x) + 4;
    panLimits.minZ = Math.min(...zs, center.z) - 3;
    panLimits.maxZ = Math.max(...zs, center.z) + 3;
    panLimits.maxY = next.bounds.maxY;
  }

  function clampTarget() {
    if (!layout || layout.nodes.length === 0 || flight) return;
    const t = controls.target;
    const x = MathUtils.clamp(t.x, panLimits.minX, panLimits.maxX);
    const y = MathUtils.clamp(t.y, -10, panLimits.maxY);
    const z = MathUtils.clamp(t.z, panLimits.minZ, panLimits.maxZ);
    if (x === t.x && y === t.y && z === t.z) return;
    camera.position.x += x - t.x;
    camera.position.y += y - t.y;
    camera.position.z += z - t.z;
    t.set(x, y, z);
  }

  function progress(start: number, now: number, duration: number) {
    return MathUtils.clamp((now - start) / duration, 0, 1);
  }

  function tick(now: number) {
    frame = 0;
    if (disposed) return;
    if (flight) {
      if (flight.start < 0) flight.start = now;
      const t = progress(flight.start, now, flight.duration);
      const eased = easeInOut(t);
      controls.target.lerpVectors(flight.fromTarget, flight.toTarget, eased);
      flightOffset.set(
        MathUtils.lerp(flight.from.radius, flight.to.radius, eased),
        MathUtils.lerp(flight.from.phi, flight.to.phi, eased),
        MathUtils.lerp(flight.from.theta, flight.to.theta, eased),
      );
      camera.position.copy(controls.target).add(flightVector.setFromSpherical(flightOffset));
      camera.lookAt(controls.target);
      if (t >= 1) {
        flight = null;
        controls.update();
      }
    } else {
      controls.update();
      clampTarget();
    }

    if (entering !== null && tableLayer) {
      if (entering < 0) entering = now;
      const t = progress(entering, now, ENTER_MS);
      tableLayer.position.y = -0.6 * (1 - easeOut(t));
      if (t >= 1) entering = null;
    }

    if (selecting && selector) {
      if (selecting.start < 0) selecting.start = now;
      const t = progress(selecting.start, now, SELECT_MS);
      const eased = easeOut(t);
      selectMat.opacity = MathUtils.lerp(selecting.from, selecting.to, eased);
      selector.scale.setScalar(selecting.scale * MathUtils.lerp(0.9, 1, selectMat.opacity));
      if (t >= 1) {
        selector.visible = selecting.to > 0;
        selecting = null;
      }
    }

    const live = animating();
    if (live) animateLive(now / 1000);
    renderer.render(scene, camera);
    if (flight || live || entering !== null || selecting) requestRender();
  }

  function invalidate() {
    requestRender();
  }

  controls.addEventListener("change", () => {
    clampTarget();
    invalidate();
  });
  controls.addEventListener("start", () => {
    flight = null;
  });
  const onVisibility = () => invalidate();
  document.addEventListener("visibilitychange", onVisibility);

  function resize() {
    width = Math.max(host.clientWidth, 1);
    height = Math.max(host.clientHeight, 1);
    renderer.setSize(width, height);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    updateLimits();
    invalidate();
  }

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(host);

  function overviewTarget() {
    if (!layout) return new Vector3();
    const b = layout.bounds;
    return new Vector3(0, (layout.stages[0]?.y ?? 0) + 1, (b.minZ + b.maxZ) / 2);
  }

  function overviewDistance() {
    if (!layout || layout.nodes.length === 0) return 40;
    const b = layout.bounds;
    const target = overviewTarget();
    const back = new Vector3().setFromSphericalCoords(1, OVERVIEW_POLAR, OVERVIEW_AZIMUTH);
    const right = new Vector3().crossVectors(camera.up, back).normalize();
    const up = new Vector3().crossVectors(back, right).normalize();
    const tanV = Math.tan(MathUtils.degToRad(FOV / 2)) / 1.05;
    const tanH = tanV * camera.aspect;
    const corner = new Vector3();
    let distance = 0;
    for (const stage of layout.stages) {
      for (const sx of [-1, 1]) {
        for (const z of [stage.front, stage.back]) {
          for (const y of [stage.y - 2, stage.y + 4]) {
            corner.set((sx * stage.width) / 2, y, z).sub(target);
            const along = corner.dot(back);
            distance = Math.max(
              distance,
              Math.abs(corner.dot(right)) / tanH + along,
              Math.abs(corner.dot(up)) / tanV + along,
            );
          }
        }
      }
    }
    const hall = hallFrame(layout);
    corner.set(0, hall.logoY + BACK_LOGO_SIZE / 2 + 0.5, hall.back).sub(target);
    distance = Math.max(distance, Math.abs(corner.dot(up)) / tanV + corner.dot(back));
    // Leave room for the controls docked at the bottom of the view.
    corner.set(0, 0, b.maxZ).sub(target);
    distance = Math.max(distance, Math.abs(corner.dot(up)) / (tanV * 0.72) + corner.dot(back));
    return Math.max(distance, b.maxY, controls.minDistance);
  }

  function updateLimits() {
    const distance = overviewDistance();
    controls.maxDistance = Math.max(distance * 1.25, 50);
    camera.far = controls.maxDistance * 4;
    camera.updateProjectionMatrix();
    if (layout) {
      scene.fog = new Fog(palette.background, controls.maxDistance * 0.8, controls.maxDistance * 2.2);
    }
  }

  /** Drops leftover drag inertia so it cannot jerk the camera after a flight. */
  function settleControls() {
    const damping = controls.enableDamping;
    if (!damping) return;
    const position = camera.position.clone();
    const target = controls.target.clone();
    controls.enableDamping = false;
    controls.update();
    controls.enableDamping = damping;
    camera.position.copy(position);
    controls.target.copy(target);
    camera.lookAt(target);
  }

  function moveTo(target: Vector3, distance: number, azimuth: number, polar: number, animate = true) {
    const to = new Spherical(distance, polar, azimuth);
    if (!flight) settleControls();
    if (!animate || reducedMotion.matches) {
      flight = null;
      controls.target.copy(target);
      camera.position.copy(target).add(flightVector.setFromSpherical(to));
      controls.update();
      invalidate();
      return;
    }
    const from = new Spherical().setFromVector3(flightVector.subVectors(camera.position, controls.target));
    const travel = controls.target.distanceTo(target) + Math.abs(from.radius - to.radius);
    flight = {
      start: -1,
      duration: MathUtils.clamp(FLIGHT_MIN_MS + travel * 12, FLIGHT_MIN_MS, FLIGHT_MAX_MS),
      fromTarget: controls.target.clone(),
      toTarget: target,
      from,
      to,
    };
    invalidate();
  }

  function resetView(animate = true) {
    if (!layout) return;
    moveTo(overviewTarget(), overviewDistance(), OVERVIEW_AZIMUTH, OVERVIEW_POLAR, animate);
  }

  function focusTable(id: string, animate = true) {
    const table = tables.get(id);
    if (!table) return false;
    const { x, y, z, scale } = table.node;
    const fit = camera.aspect < 1 ? 1.3 / Math.max(camera.aspect, 0.5) : 1;
    const shift = width > 900 ? 1.8 * scale : 0;
    const drop = width <= 640 ? -3.8 * scale : 0;
    moveTo(
      new Vector3(x + shift, y + 1.7 * scale + drop, z - 0.4 * scale),
      10 * scale * fit,
      MathUtils.degToRad(12),
      MathUtils.degToRad(60),
      animate,
    );
    return true;
  }

  function zoomBy(factor: number) {
    const base = flight
      ? flight.to.clone()
      : new Spherical().setFromVector3(flightVector.subVectors(camera.position, controls.target));
    const target = (flight ? flight.toTarget : controls.target).clone();
    const distance = MathUtils.clamp(base.radius * factor, controls.minDistance, controls.maxDistance);
    moveTo(target, distance, base.theta, base.phi);
  }

  const own = <T extends { dispose: () => void }>(item: T) => {
    owned.push(item);
    return item;
  };

  function block(
    parent: Object3D,
    material: Material,
    sx: number, sy: number, sz: number,
    x: number, y: number, z: number,
    geometry: BufferGeometry = geo.box,
  ) {
    const mesh = new Mesh(geometry, material);
    mesh.scale.set(sx, sy, sz);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }

  function wall(parent: Object3D, material: Material, w: number, h: number, x: number, y: number, z: number, rotY = 0) {
    const mesh = new Mesh(geo.plane, material);
    mesh.scale.set(w, h, 1);
    mesh.position.set(x, y, z);
    mesh.rotation.y = rotY;
    parent.add(mesh);
    return mesh;
  }

  function wallLogo(root: Group, size: number, x: number, y: number, z: number, rotY = 0) {
    const w = logoRatio >= 1 ? size : size * logoRatio;
    const h = logoRatio >= 1 ? size / logoRatio : size;
    const nx = Math.sin(rotY);
    const nz = Math.cos(rotY);
    wall(root, mat.frame, w + size * 0.12, h + size * 0.12, x, y, z, rotY);
    wall(root, logoMat, w, h, x + nx * 0.05, y, z + nz * 0.05, rotY);
  }

  function buildHall(root: Group, next: Bracket3DLayout) {
    const { width: hallW, depth: hallD, back, front, logoY, height: wallH } = hallFrame(next);
    const stage = next.stages[0]!;

    const floorTex = own(createFloorTexture(palette.floor, palette.floorLine));
    floorTex.wrapS = floorTex.wrapT = RepeatWrapping;
    floorTex.repeat.set(hallW / 6, hallD / 6);
    mat.floor.map = floorTex;
    mat.floor.needsUpdate = true;
    const floor = new Mesh(geo.plane, mat.floor);
    floor.rotation.x = -Math.PI / 2;
    floor.scale.set(hallW, hallD, 1);
    root.add(floor);

    // Single-sided walls keep the hall visible when the camera pulls outside.
    const sides: [number, number, number, number][] = [
      [hallW, 0, back, 0],
      [hallW, 0, front, Math.PI],
      [hallD, -hallW / 2, 0, Math.PI / 2],
      [hallD, hallW / 2, 0, -Math.PI / 2],
    ];
    for (const [w, x, z, rot] of sides) {
      wall(root, mat.wall, w, wallH, x, wallH / 2, z, rot);
      wall(root, mat.trim, w, 1.2, x + Math.sin(rot) * 0.03, 0.6, z + Math.cos(rot) * 0.03, rot);
    }

    if (!logoReady) return;

    wallLogo(root, BACK_LOGO_SIZE, 0, logoY, back + 0.06);

    const count = Math.max(1, Math.min(4, Math.round(hallD / 20)));
    const gap = hallD / count;
    for (let i = 0; i < count; i++) {
      const z = back + gap * (i + 0.5);
      for (const side of [-1, 1]) {
        wallLogo(root, 4, side * (hallW / 2 - 0.06), stage.y + 5, z, -side * (Math.PI / 2));
      }
    }
  }

  function buildStage(root: Group, stage: Bracket3DStage) {
    const depth = stage.front - stage.back;
    const centerZ = (stage.front + stage.back) / 2;
    const body = stage.isFinal ? mat.finalStage : mat.stage;

    block(root, body, stage.width, stage.y, depth, 0, stage.y / 2, centerZ);
    block(root, stage.isFinal ? mat.carpet : mat.stageTop, stage.width, 0.08, depth, 0, stage.y + 0.04, centerZ);
    block(root, mat.gold, stage.width + 0.1, 0.16, 0.16, 0, stage.y, stage.front);

    const labelW = Math.min(stage.width * 0.5, stage.isFinal ? 9 : 7);
    const labelH = labelW * (160 / 1024);
    const labelMat = own(new MeshBasicMaterial({ map: own(createStageLabelTexture(stage.label, stage.isFinal)) }));
    wall(root, labelMat, labelW, labelH, 0, stage.y / 2, stage.front + 0.02);

    if (stage.isFinal) {
      const archZ = stage.back + 0.8;
      const half = stage.width / 2 - 1;
      for (const side of [-1, 1]) {
        block(root, mat.gold, 0.6, 7, 0.6, side * half, stage.y + 3.5, archZ, geo.cylinder);
        block(root, lampMat, 0.9, 0.9, 0.9, side * half, stage.y + 7.4, archZ, geo.sphere);
        const tx = side * (half - 0.4);
        const tz = stage.front - 1.4;
        block(root, mat.dark, 1, 1.2, 1, tx, stage.y + 0.6, tz);
        block(root, mat.gold, 2.6, 2.6, 2.6, tx, stage.y + 1.2, tz, propGeo.trophy);
      }
      block(root, mat.gold, half * 2, 0.4, 0.4, 0, stage.y + 7, archZ);
    }
  }

  function buildFinalDais(root: Group, next: Bracket3DLayout) {
    const finalIndex = next.stages.findIndex((stage) => stage.isFinal);
    for (const node of next.nodes) {
      if (node.stage !== finalIndex) continue;
      const r = 6.4 * node.scale;
      block(root, mat.gold, r, 0.06, r, node.x, node.y + 0.1, node.z, geo.disc);
      block(root, mat.dark, r - 0.4, 0.08, r - 0.4, node.x, node.y + 0.11, node.z, geo.disc);
    }
  }

  function instanced(geometry: BufferGeometry, material: Material, count: number) {
    const mesh = new InstancedMesh(geometry, material, Math.max(count, 1));
    mesh.count = count;
    mesh.frustumCulled = false;
    own(mesh);
    return mesh;
  }

  const tmpMatrix = new Matrix4();
  const tmpPos = new Vector3();
  const tmpQuat = new Quaternion();
  const tmpScale = new Vector3();
  const upAxis = new Vector3(0, 1, 0);
  const hidden = new Matrix4().makeScale(0, 0, 0);

  function place(
    mesh: InstancedMesh,
    i: number,
    node: Bracket3DNode,
    lx: number, ly: number, lz: number,
    sx = 1, sy = sx, sz = sx,
    rotY = 0,
  ) {
    const s = node.scale;
    tmpPos.set(node.x + lx * s, node.y + 0.08 + ly * s, node.z + lz * s);
    tmpQuat.setFromAxisAngle(upAxis, rotY);
    tmpScale.set(sx * s, sy * s, sz * s);
    mesh.setMatrixAt(i, tmpMatrix.compose(tmpPos, tmpQuat, tmpScale));
  }

  function hide(mesh: InstancedMesh, i: number) {
    mesh.setMatrixAt(i, hidden);
  }

  /** Point in a seat's local frame: forward is toward the table. */
  function seatPoint(angle: number, radius: number, side = 0, forward = 0) {
    const sin = Math.sin(angle);
    const cos = Math.cos(angle);
    const r = radius - forward;
    return { x: sin * r + cos * side, z: cos * r - sin * side };
  }

  function makeLabel(node: Bracket3DNode, lx: number, ly: number, lz: number, w: number, h: number, turn: number): Label {
    const s = node.scale;
    const mesh = new Mesh(geo.plane, own(new MeshBasicMaterial()));
    mesh.scale.set(w * s, h * s, 1);
    mesh.rotation.y = turn;
    mesh.position.set(node.x + lx * s, node.y + 0.08 + ly * s, node.z + lz * s);
    mesh.userData.matchId = node.id;
    return mesh;
  }

  function offsetOn(origin: { x: number; z: number; turn: number }, dx: number, dz: number) {
    const c = Math.cos(origin.turn);
    const s = Math.sin(origin.turn);
    return { x: origin.x + dx * c + dz * s, z: origin.z - dx * s + dz * c };
  }

  function buildTables(root: Group, next: Bracket3DLayout) {
    const nodes = next.nodes;
    const n = nodes.length;
    const finalIndex = next.stages.findIndex((stage) => stage.isFinal);

    const p: Record<string, InstancedMesh> = {
      rug: instanced(geo.plane, mat.rug, n),
      frame: instanced(tableGeo.frame, mat.wood, n),
      rim: instanced(tableGeo.rim, mat.woodLight, n),
      inlay: instanced(tableGeo.inlay, mat.state, n),
      chairFrame: instanced(tableGeo.chairFrame, mat.wood, n * 4),
      chairCushion: instanced(tableGeo.chairCushion, mat.cloth, n * 4),
      plaque: instanced(geo.box, mat.dark, n),
      totem: instanced(geo.box, mat.dark, n),
      totemPost: instanced(geo.cylinder, mat.wood, n * 2),
      totemCap: instanced(geo.box, mat.gold, n),
      stand: instanced(geo.box, mat.woodLight, n),
      standLink: instanced(geo.box, mat.gold, n),
      thobe: instanced(seatedGeo.thobe, mat.thobe, n * 4),
      sash: instanced(seatedGeo.sash, mat.cloth, n * 4),
      arm: instanced(seatedGeo.arm, mat.thobe, n * 8),
      hand: instanced(seatedGeo.hand, mat.skin, n * 8),
      fan: instanced(propGeo.cardFan, mat.card, n * 4),
      standThobe: instanced(standingGeo.thobe, mat.thobe, n * 4),
      standHands: instanced(standingGeo.hands, mat.skin, n * 4),
      standSash: instanced(standingGeo.sash, mat.cloth, n * 4),
      face: instanced(headGeo.face, mat.skin, n * 4),
      beard: instanced(headGeo.beard, mat.beard, n * 4),
      shemagh: instanced(headGeo.scarf, mat.shemagh, n * 4),
      ghutra: instanced(headGeo.scarf, mat.ghutra, n * 4),
      agal: instanced(headGeo.agal, mat.agal, n * 4),
      playedCard: instanced(geo.box, mat.card, n),
      liveLamp: instanced(geo.sphere, mat.live, n),
      deck: instanced(geo.box, mat.cardBack, n),
      hourglass: instanced(propGeo.hourglassFrame, mat.wood, n),
      sand: instanced(propGeo.hourglassSand, mat.sand, n),
      trophy: instanced(propGeo.trophy, mat.gold, n),
      pause: instanced(propGeo.pause, mat.pause, n),
    };
    parts = p;

    const normalNodes = nodes.filter((node) => node.stage !== finalIndex);
    const finalNodes = nodes.filter((node) => node.stage === finalIndex);
    const felt = instanced(geo.plane, feltMat, normalNodes.length);
    const finalFelt = instanced(geo.plane, finalFeltMat, finalNodes.length);
    const flat = new Quaternion()
      .setFromAxisAngle(upAxis, SEAT_TURN)
      .multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -Math.PI / 2));
    const layFlat = (mesh: InstancedMesh, i: number, node: Bracket3DNode, y: number, size: number) => {
      const s = node.scale;
      tmpPos.set(node.x, node.y + 0.08 + y * s, node.z);
      tmpScale.set(size * s, size * s, 1);
      mesh.setMatrixAt(i, tmpMatrix.compose(tmpPos, flat, tmpScale));
    };
    normalNodes.forEach((node, i) => layFlat(felt, i, node, 0.905, 1.6));
    finalNodes.forEach((node, i) => layFlat(finalFelt, i, node, 0.905, 1.6));

    const teamColor = new Color();
    for (const key of ["sash", "standSash"]) {
      for (let j = 0; j < n * 4; j++) p[key]!.setColorAt(j, teamColor);
    }
    nodes.forEach((node, i) => {
      if (node.stage === finalIndex) hide(p.rug!, i);
      else layFlat(p.rug!, i, node, 0.01, 3.4);
      place(p.frame!, i, node, 0, 0, 0, 1, 1, 1, SEAT_TURN);
      place(p.rim!, i, node, 0, 0, 0, 1, 1, 1, SEAT_TURN);
      place(p.inlay!, i, node, 0, 0, 0, 1, 1, 1, SEAT_TURN);

      SEATS.forEach((seat, k) => {
        const j = i * 4 + k;
        const c = seatPoint(seat.angle, SEAT_RADIUS);
        place(p.chairFrame!, j, node, c.x, 0, c.z, 1, 1, 1, seat.angle);
        place(p.chairCushion!, j, node, c.x, 0, c.z, 1, 1, 1, seat.angle);
        p.chairCushion!.setColorAt(j, teamColor.set(TEAM_COLORS[seat.side]));
      });

      place(p.plaque!, i, node, 0, 0.48, 1.42, 1.0, 0.76, 0.12);

      // Score stand behind the table.
      const bw = BOARD.width;
      const panelH = bw / 4;
      const statusH = (bw * 112) / 1024;
      const boardH = panelH + statusH;
      const boardY = BOARD.bottom + boardH / 2;
      place(p.totem!, i, node, BOARD.x, boardY, BOARD.z, bw + 0.12, boardH + 0.12, 0.14, BOARD.turn);
      place(p.totemCap!, i, node, BOARD.x, boardY + boardH / 2 + 0.1, BOARD.z, bw + 0.24, 0.08, 0.2, BOARD.turn);
      [-1, 1].forEach((dir, k) => {
        const post = offsetOn(BOARD, dir * (bw / 2 - 0.2), -0.1);
        place(p.totemPost!, i * 2 + k, node, post.x, boardY / 2, post.z, 0.1, boardY, 0.1);
      });

      const sakkaSize = boardH;
      const sakkaX = -(bw / 2 + sakkaSize / 2 + 0.14);
      const stand = offsetOn(BOARD, sakkaX, 0);
      place(p.stand!, i, node, stand.x, boardY, stand.z, sakkaSize + 0.1, sakkaSize + 0.1, 0.14, BOARD.turn);
      const link = offsetOn(BOARD, -bw / 2 - 0.07, 0);
      place(p.standLink!, i, node, link.x, boardY, link.z, 0.2, 0.12, 0.1, BOARD.turn);

      const number = makeLabel(node, 0, 0.48, 1.485, 0.93, 0.7, 0);
      const sk = offsetOn(BOARD, sakkaX, 0.075);
      const sakka = makeLabel(node, sk.x, boardY, sk.z, sakkaSize, sakkaSize, BOARD.turn);
      const st = offsetOn(BOARD, 0, 0.075);
      const status = makeLabel(node, st.x, boardY + panelH / 2, st.z, bw, statusH, BOARD.turn);
      const us = offsetOn(BOARD, bw / 4, 0.075);
      const them = offsetOn(BOARD, -bw / 4, 0.075);
      const usScore = makeLabel(node, us.x, boardY - statusH / 2, us.z, bw / 2, panelH, BOARD.turn);
      const themScore = makeLabel(node, them.x, boardY - statusH / 2, them.z, bw / 2, panelH, BOARD.turn);

      root.add(number, sakka, status, usScore, themScore);
      tables.set(node.id, { node, index: i, number, sakka, status, usScore, themScore, keys: {} });
    });

    root.add(...Object.values(p), felt, finalFelt);

    selector = new Mesh(geo.ring, selectMat);
    selector.rotation.x = -Math.PI / 2;
    selector.visible = false;
    root.add(selector);
  }

  function clearWorld() {
    if (world) scene.remove(world);
    for (const item of owned) item.dispose();
    for (const texture of textureCache.values()) texture.dispose();
    textureCache.clear();
    owned = [];
    world = null;
    tableLayer = null;
    entering = null;
    selecting = null;
    tables.clear();
    parts = null;
    liveTables = [];
    selector = null;
  }

  function captureFrame() {
    if (!fadeCtx) return;
    renderer.render(scene, camera);
    const remaining = fadeAnimation ? Number(getComputedStyle(fade).opacity) : 0;
    let previous: HTMLCanvasElement | null = null;
    if (remaining > 0.01) {
      previous = document.createElement("canvas");
      previous.width = fade.width;
      previous.height = fade.height;
      previous.getContext("2d")?.drawImage(fade, 0, 0);
    }
    fadeAnimation?.cancel();
    fade.width = canvas.width;
    fade.height = canvas.height;
    fadeCtx.globalAlpha = 1;
    fadeCtx.drawImage(canvas, 0, 0);
    if (previous) {
      fadeCtx.globalAlpha = remaining;
      fadeCtx.drawImage(previous, 0, 0, fade.width, fade.height);
      fadeCtx.globalAlpha = 1;
    }
    const animation = fade.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: reducedMotion.matches ? 150 : FADE_MS,
      easing: "cubic-bezier(0.33, 0, 0.2, 1)",
    });
    fadeAnimation = animation;
    animation.onfinish = () => {
      if (fadeAnimation === animation) fadeAnimation = null;
    };
  }

  function setLayout(next: Bracket3DLayout) {
    const changing = !!world && next !== layout && next.nodes.length > 0;
    if (changing) captureFrame();
    layout = next;
    clearWorld();
    if (next.nodes.length === 0) {
      invalidate();
      return;
    }
    world = new Group();
    buildHall(world, next);
    for (const stage of next.stages) buildStage(world, stage);
    tableLayer = new Group();
    world.add(tableLayer);
    buildFinalDais(tableLayer, next);
    buildTables(tableLayer, next);
    scene.add(world);
    updatePanLimits(next);
    updateLimits();
    applyData();
    select(selectedId, false);
    if (changing && !reducedMotion.matches) {
      entering = -1;
      tableLayer.position.y = -0.6;
    }
  }

  function setMap(
    table: TableView,
    slot: string,
    material: MeshBasicMaterial,
    key: string,
    create: () => Texture,
  ) {
    if (table.keys[slot] === key) return;
    let texture = textureCache.get(key);
    if (!texture) {
      texture = create();
      textureCache.set(key, texture);
    }
    material.map = texture;
    material.needsUpdate = true;
    table.keys[slot] = key;
  }

  function pruneTextures() {
    const used = new Set<string>();
    for (const table of tables.values()) for (const key of Object.values(table.keys)) used.add(key);
    for (const [key, texture] of textureCache) {
      if (used.has(key)) continue;
      texture.dispose();
      textureCache.delete(key);
    }
  }

  const tmpColor = new Color();

  function poseArms(node: Bracket3DNode, j: number, angle: number, reach: number, lift: number) {
    const p = parts!;
    [-1, 1].forEach((dir, m) => {
      const a = j * 2 + m;
      const forward = 0.24 + (dir === 1 ? reach : 0);
      const up = dir === 1 ? lift : 0;
      const arm = seatPoint(angle, SEAT_RADIUS, dir * 0.2, forward);
      place(p.arm!, a, node, arm.x, 1.02 + up, arm.z, 1, 1, 1, angle);
      const hand = seatPoint(angle, SEAT_RADIUS, dir * 0.17, forward + 0.17);
      place(p.hand!, a, node, hand.x, 0.98 + up, hand.z);
    });
    const fan = seatPoint(angle, SEAT_RADIUS, -0.12, 0.46);
    place(p.fan!, j, node, fan.x, 1.1, fan.z, 1, 1, 1, angle);
  }

  function poseHead(node: Bracket3DNode, j: number, side: "us" | "them", x: number, y: number, z: number, angle: number) {
    const p = parts!;
    place(p.face!, j, node, x, y, z, 1, 1, 1, angle);
    place(p.beard!, j, node, x, y, z, 1, 1, 1, angle);
    place(p.agal!, j, node, x, y, z, 1, 1, 1, angle);
    const scarf = side === "them" ? p.shemagh! : p.ghutra!;
    const other = side === "them" ? p.ghutra! : p.shemagh!;
    place(scarf, j, node, x, y, z, 1, 1, 1, angle);
    hide(other, j);
  }

  function hidePlayer(j: number) {
    const p = parts!;
    for (const key of ["thobe", "sash", "fan", "standThobe", "standHands", "standSash", "face", "beard", "shemagh", "ghutra", "agal"]) {
      hide(p[key]!, j);
    }
    for (const m of [0, 1]) {
      hide(p.arm!, j * 2 + m);
      hide(p.hand!, j * 2 + m);
    }
  }

  function applyData() {
    if (!parts) return;
    const p = parts;
    liveTables = [];

    for (const table of tables.values()) {
      const info = data.get(table.node.id);
      if (!info) continue;
      const { node, index } = table;
      const state = info.state;

      setMap(table, "number", table.number.material, `n:${info.table}:${state}`, () => createTableNumberTexture(info.table, state));
      setMap(table, "sakka", table.sakka.material, `s:${info.sakkaCount}:${info.sakkaText}`, () => createSakkaTexture(info.sakkaCount, info.sakkaText));
      setMap(table, "status", table.status.material, `t:${info.statusText}:${state}:${info.requester}`, () => createStatusTexture(info.statusText, state, info.requester));
      (["us", "them"] as const).forEach((side, si) => {
        const label = side === "us" ? table.usScore : table.themScore;
        const score = info.score ? info.score[si]! : null;
        const sakkaScore = info.sakkaScore ? info.sakkaScore[si]! : null;
        const outcome = info.winner ? (info.winner === side ? "won" : "lost") : null;
        const teamName = side === "us" ? info.usTeam : info.themTeam;
        const players = info[side];
        const key = JSON.stringify([side, score, sakkaScore, outcome, players, teamName]);
        setMap(table, side, label.material, key, () =>
          createTeamScoreTexture(side, score, sakkaScore, outcome, players, teamName),
        );
      });

      const brightness = info.dimmed ? 0.35 : 1;
      for (const label of [table.number, table.sakka, table.status, table.usScore, table.themScore]) {
        label.material.color.setScalar(brightness);
      }

      p.inlay!.setColorAt(index, tmpColor.set(STATE_COLORS[state] ?? STATE_COLORS.Created!));

      const ended = state === "Ended";
      const upcoming = state === "Created";
      const running = state === "Running";
      const paused = state === "Paused";

      if (ended) hide(p.deck!, index);
      else {
        const deckH = 0.05 + Math.min(info.sakkaCount, 7) * 0.05;
        place(p.deck!, index, node, 0, 0.905 + deckH / 2, -0.9, 0.16, deckH, 0.22);
      }

      if (upcoming) {
        place(p.hourglass!, index, node, 0, 0.905, 0.7, 1.5);
        place(p.sand!, index, node, 0, 0.905, 0.7, 1.5);
      } else {
        hide(p.hourglass!, index);
        hide(p.sand!, index);
      }

      if (ended && info.winner) {
        const seat = SEATS.find((s) => s.side === info.winner)!;
        const t = seatPoint(seat.angle, 0.45);
        place(p.trophy!, index, node, t.x, 0.905, t.z, 1.2);
      } else hide(p.trophy!, index);

      if (paused) place(p.pause!, index, node, 0, 1.0, 0.7, 1.3);
      else hide(p.pause!, index);

      if (running || paused) place(p.playedCard!, index, node, 0.15, 0.915, 0.55, 0.12, 0.01, 0.17, 0.4);
      else hide(p.playedCard!, index);

      if (running) {
        place(p.liveLamp!, index, node, BOARD.x, BOARD_TOP + 0.3, BOARD.z, 0.22);
        if (!info.dimmed) liveTables.push(table);
      } else hide(p.liveLamp!, index);

      SEATS.forEach((seat, k) => {
        const j = index * 4 + k;
        const assigned = seat.side === "us" ? info.usSeated : info.themSeated;

        hidePlayer(j);
        if (!assigned || ended) return;
        tmpColor.set(TEAM_COLORS[seat.side]);
        if (info.dimmed) tmpColor.multiplyScalar(0.4);

        if (upcoming) {
          const at = seatPoint(seat.angle, SEAT_RADIUS + 0.7);
          place(p.standThobe!, j, node, at.x, 0, at.z, 1, 1, 1, seat.angle);
          place(p.standHands!, j, node, at.x, 0, at.z, 1, 1, 1, seat.angle);
          place(p.standSash!, j, node, at.x, 0, at.z, 1, 1, 1, seat.angle);
          p.standSash!.setColorAt(j, tmpColor);
          poseHead(node, j, seat.side, at.x, 1.5, at.z, seat.angle);
        } else {
          const at = seatPoint(seat.angle, SEAT_RADIUS);
          place(p.thobe!, j, node, at.x, 0, at.z, 1, 1, 1, seat.angle);
          place(p.sash!, j, node, at.x, 0, at.z, 1, 1, 1, seat.angle);
          p.sash!.setColorAt(j, tmpColor);
          poseArms(node, j, seat.angle, 0, 0);
          const head = seatPoint(seat.angle, SEAT_RADIUS, 0, -0.04);
          poseHead(node, j, seat.side, head.x, 1.22, head.z, seat.angle);
        }
      });
    }

    for (const mesh of Object.values(p)) {
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
    pruneTextures();
    invalidate();
  }

  function animateLive(time: number) {
    if (!parts) return;
    const p = parts;
    for (const table of liveTables) {
      const info = data.get(table.node.id);
      if (!info) continue;
      const { node, index } = table;
      const clock = time * 0.6 + index * 0.37;
      const turn = Math.floor(clock) % 4;
      const phase = clock % 1;

      SEATS.forEach((seat, k) => {
        const assigned = seat.side === "us" ? info.usSeated : info.themSeated;
        if (!assigned) return;
        const j = index * 4 + k;
        const active = k === turn ? 0.5 - 0.5 * Math.cos(phase * Math.PI * 2) : 0;
        poseArms(node, j, seat.angle, active * 0.18, active * 0.08);
        const head = seatPoint(seat.angle, SEAT_RADIUS, 0, -0.04);
        const sway = Math.sin(time * 0.9 + j) * 0.2;
        poseHead(node, j, seat.side, head.x, 1.22 + Math.sin(time * 1.4 + j) * 0.008, head.z, seat.angle + sway);
      });

      place(p.liveLamp!, index, node, BOARD.x, BOARD_TOP + 0.3, BOARD.z, 0.21 + Math.sin(time * 2.4) * 0.03);

      const seat = SEATS[turn]!;
      const travel = MathUtils.smoothstep(phase, 0.2, 0.8);
      const card = seatPoint(seat.angle, MathUtils.lerp(0.85, 0.3, travel), 0.15);
      const arc = Math.sin(travel * Math.PI) * 0.25;
      const shown = MathUtils.smoothstep(phase, 0, 0.2) * (1 - MathUtils.smoothstep(phase, 0.82, 1));
      place(p.playedCard!, index, node, card.x, 0.92 + arc, card.z, 0.12 * shown, 0.01 * shown, 0.17 * shown, seat.angle + travel);
    }
    for (const key of ["arm", "hand", "fan", "face", "beard", "shemagh", "ghutra", "agal", "playedCard", "liveLamp"]) {
      p[key]!.instanceMatrix.needsUpdate = true;
    }
  }

  function setData(next: Map<string, Bracket3DTableData>) {
    data = next;
    applyData();
  }

  function select(id: string | null, animate = true) {
    const changed = id !== selectedId;
    selectedId = id;
    if (!selector) return;
    const table = id ? tables.get(id) : undefined;
    const smooth = animate && !reducedMotion.matches;
    if (table) {
      const { x, y, z, scale } = table.node;
      selector.position.set(x, y + 0.16, z);
      selector.visible = true;
      if (smooth && changed) {
        selectMat.opacity = 0;
        selecting = { start: -1, scale, from: 0, to: 1 };
      } else if (!selecting) {
        selectMat.opacity = 1;
        selector.scale.setScalar(scale);
      }
    } else if (smooth && selector.visible) {
      if (changed) selecting = { start: -1, scale: selector.scale.x / MathUtils.lerp(0.9, 1, selectMat.opacity), from: selectMat.opacity, to: 0 };
    } else {
      selecting = null;
      selector.visible = false;
    }
    invalidate();
  }

  function setTheme(dark: boolean) {
    palette = dark ? DARK : LIGHT;
    scene.background = new Color(palette.background);
    mat.wall.color.set(palette.wall);
    mat.trim.color.set(palette.trim);
    mat.frame.color.set(palette.frame);
    mat.stage.color.set(palette.stage);
    mat.stageTop.color.set(palette.stageTop);
    ambient.intensity = 0.9 * palette.light;
    if (layout) setLayout(layout);
    invalidate();
  }

  function applyWallLogo(image: HTMLImageElement | null) {
    logoMat.map?.dispose();
    logoMat.map = null;
    logoReady = !!image;
    if (image) {
      const logo = createLogoTexture(image);
      logoMat.map = logo.texture;
      logoRatio = logo.ratio;
    }
    logoMat.needsUpdate = true;
  }

  /** Shows the given image on the hall walls, falling back to the brand logo. */
  async function setWallLogo(src: string | null) {
    if (src === wallLogoSrc) return;
    wallLogoSrc = src;
    const request = ++wallLogoRequest;
    const image = src ? await loadLogoImage(src) : null;
    if (disposed || request !== wallLogoRequest) return;
    if (!image) wallLogoSrc = null;
    applyWallLogo(image ?? brandImage);
    if (layout) setLayout(layout);
  }

  void Promise.all([loadLogoImage(options.logoSrc), document.fonts?.ready]).then(([image]) => {
    if (disposed) return;
    if (image) {
      brandImage = image;
      if (!logoReady) applyWallLogo(image);
      feltMat.map = keep(createFeltTexture(image, "#1d6b4a"));
      finalFeltMat.map = keep(createFeltTexture(image, "#8a2433"));
      feltMat.needsUpdate = true;
      finalFeltMat.needsUpdate = true;
    }
    if (layout) setLayout(layout);
  });

  const raycaster = new Raycaster();
  const pointer = new Vector2();
  const hitBox = new Vector3();

  function pick(event: PointerEvent) {
    const rect = canvas.getBoundingClientRect();
    pointer.set(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1);
    raycaster.setFromCamera(pointer, camera);

    const targets: Object3D[] = [];
    for (const table of tables.values()) {
      targets.push(table.number, table.sakka, table.status, table.usScore, table.themScore);
    }
    const hit = raycaster.intersectObjects(targets, false)[0];

    let best: string | null = null;
    let bestDistance = hit?.distance ?? Infinity;
    for (const table of tables.values()) {
      const { x, y, z, scale } = table.node;
      hitBox.set(x, y + 0.9 * scale, z);
      const radius = 1.8 * scale;
      if (raycaster.ray.distanceSqToPoint(hitBox) > radius * radius) continue;
      const distance = raycaster.ray.origin.distanceTo(hitBox);
      if (distance < bestDistance) {
        bestDistance = distance;
        best = table.node.id;
      }
    }
    return best ?? (hit?.object.userData.matchId as string | undefined) ?? null;
  }

  let press: { x: number; y: number } | null = null;

  function onPointerDown(event: PointerEvent) {
    canvas.focus({ preventScroll: true });
    press = event.button === 0 && event.isPrimary ? { x: event.clientX, y: event.clientY } : null;
    canvas.style.cursor = "grabbing";
  }

  function onPointerUp(event: PointerEvent) {
    canvas.style.cursor = "grab";
    if (!press) return;
    const moved = Math.hypot(event.clientX - press.x, event.clientY - press.y);
    press = null;
    if (moved <= CLICK_TOLERANCE) options.onTableClick(pick(event));
  }

  function onPointerCancel() {
    press = null;
    canvas.style.cursor = "grab";
  }

  canvas.addEventListener("pointerdown", onPointerDown);
  canvas.addEventListener("pointerup", onPointerUp);
  canvas.addEventListener("pointercancel", onPointerCancel);

  function onContextLost(event: Event) {
    event.preventDefault();
    options.onContextLost();
  }
  canvas.addEventListener("webglcontextlost", onContextLost);

  function dispose() {
    disposed = true;
    cancelAnimationFrame(frame);
    resizeObserver.disconnect();
    document.removeEventListener("visibilitychange", onVisibility);
    canvas.removeEventListener("webglcontextlost", onContextLost);
    canvas.removeEventListener("pointerdown", onPointerDown);
    canvas.removeEventListener("pointerup", onPointerUp);
    canvas.removeEventListener("pointercancel", onPointerCancel);
    fadeAnimation?.cancel();
    fade.remove();
    controls.dispose();
    clearWorld();
    logoMat.map?.dispose();
    for (const item of shared) item.dispose();
    renderer.dispose();
    canvas.remove();
  }

  resize();

  return { setLayout, setData, select, setTheme, setWallLogo, setDragMode, resetView, focusTable, zoomBy, dispose };
}
