<template>
  <div
    class="veto-ticker"
    :class="{ 'veto-ticker--preview': preview }"
    :style="rootStyle"
  >
    <VetoObsScene
      v-if="sceneMounted && sceneState !== 'failed'"
      ref="sceneRef"
      class="veto-ticker__scene"
      :class="preview ? 'veto-ticker__scene--preview' : 'veto-ticker__scene--obs'"
      :design="design"
      :items="orderedItems"
      :entering="enteringIds"
      :flashes="flashDirs"
      :pops="scorePops"
      :preview="preview"
      @ready="sceneState = 'ready'"
      @fail="sceneState = 'failed'"
    />
    <!-- Figma canvas 1920×96 — all slots use design-space percentages -->
    <div
      class="veto-ticker__frame"
      :class="{ 'veto-ticker__frame--hidden': sceneState !== 'failed' }"
    >
      <img
        class="veto-ticker__bar-bg"
        src="/veto/bar.svg"
        alt=""
        aria-hidden="true"
        width="1921"
        height="75"
      />
      <img
        class="veto-ticker__tip"
        src="/veto/tip.svg"
        alt=""
        aria-hidden="true"
        width="112"
        height="66"
      />

      <div class="veto-ticker__title">
        <img
          class="veto-ticker__title-bg"
          src="/veto/title.svg"
          alt=""
          aria-hidden="true"
          width="516"
          height="82"
        />
        <span class="veto-ticker__title-text">{{ design.title }}</span>
      </div>

      <div
        ref="wrapRef"
        class="veto-ticker__track-wrap"
        :class="{ 'veto-ticker__track-wrap--scroll': shouldScroll }"
        dir="ltr"
      >
        <div
          v-if="orderedItems.length"
          class="veto-ticker__track"
          :class="{ 'veto-ticker__track--scroll': shouldScroll }"
          :style="trackStyle"
        >
          <div
            v-for="loop in copies"
            :key="loop"
            :ref="loop === 1 ? setGroupRef : undefined"
            class="veto-ticker__group"
            :aria-hidden="loop > 1"
          >
            <span
              v-for="(item, idx) in loopItems"
              :key="`${loop}-${idx}-${item.id}`"
              class="veto-ticker__item"
              :data-veto-id="item.id"
              :class="{
                'veto-ticker__item--enter': enteringIds.has(item.id),
                'veto-ticker__item--flash-up': flashDirs.get(item.id) === 1,
                'veto-ticker__item--flash-down': flashDirs.get(item.id) === -1,
              }"
            >
              <img
                class="veto-ticker__card-bg"
                src="/veto/card.svg"
                alt=""
                aria-hidden="true"
                width="264"
                height="52"
              />
              <span class="veto-ticker__item-body" dir="ltr">
                <span class="veto-ticker__score-wrap">
                  <img
                    class="veto-ticker__score-bg"
                    src="/veto/score.svg"
                    alt=""
                    aria-hidden="true"
                    width="53"
                    height="43"
                  />
                  <span class="veto-ticker__score">{{ item.score }}</span>
                </span>
                <span class="veto-ticker__name">{{ item.name }}</span>
              </span>
            </span>
          </div>
        </div>
        <div v-else class="veto-ticker__empty">لا يوجد فيتو</div>
      </div>
    </div>

    <Teleport v-if="sceneState === 'failed'" to="body" :disabled="preview">
      <div
        class="veto-ticker__fx"
        :class="{ 'veto-ticker__fx--preview': preview }"
        :style="rootStyle"
        aria-hidden="true"
      >
        <div
          v-for="pop in scorePops"
          :key="pop.key"
          class="veto-ticker__rise"
          :class="
            pop.delta > 0 ? 'veto-ticker__rise--up' : 'veto-ticker__rise--down'
          "
          :style="riseStyle(pop)"
        >
          <span class="veto-ticker__rise-card">
            <img
              class="veto-ticker__rise-bg"
              src="/veto/card.svg"
              alt=""
              width="264"
              height="52"
            />
            <span class="veto-ticker__rise-body" dir="ltr">
              <span class="veto-ticker__rise-score">{{
                formatRiseDelta(pop.delta)
              }}</span>
              <span class="veto-ticker__rise-name">{{ pop.name }}</span>
            </span>
          </span>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script lang="ts" setup>
import type { VetoObsDesign } from "~/features/veto/types/obsDesign";
import type { VetoEntry } from "~/composables/useVetoEntries";

const sceneMounted = ref(false);
const sceneState = ref<"loading" | "ready" | "failed">("loading");
const sceneRef = ref<{ isCardOnScreen: (id: string) => boolean } | null>(null);
const VetoObsScene = defineAsyncComponent({
  loader: () => import("./VetoObsScene.client.vue"),
  onError: (_err, _retry, fail) => {
    sceneState.value = "failed";
    fail();
  },
});

const props = withDefaults(
  defineProps<{
    design: VetoObsDesign;
    items: Array<
      Pick<VetoEntry, "id" | "name" | "score"> & { visible?: boolean }
    >;
    preview?: boolean;
  }>(),
  { preview: false },
);

type ScorePop = {
  key: string;
  id: string;
  name: string;
  score: number;
  delta: number;
  x: number;
  delay: number;
  swing: 1 | -1;
};

type TickerItem = Pick<VetoEntry, "id" | "name" | "score"> & {
  visible?: boolean;
};

const wrapRef = ref<HTMLElement | null>(null);
const groupEl = ref<HTMLElement | null>(null);
const shouldScroll = ref(false);
/** Exactly two identical groups → CSS -50% loop stays seamless */
const copies = ref(2);
/** Repeat the name list inside each group until it fills the bar */
const fillTimes = ref(1);
const durationSec = ref(20);
const scorePops = ref<ScorePop[]>([]);
/** Queued until the card scrolls into the visible wrap */
const pendingFlash = ref<Map<string, 1 | -1>>(new Map());
/** Active highlight while the card is on screen */
const flashDirs = ref<Map<string, 1 | -1>>(new Map());
const flashTimers = new Map<string, number>();
const FLASH_HOLD_MS = 2000;
let flashRaf = 0;
const enteringIds = ref<Set<string>>(new Set());
const prevItems = ref<Map<string, TickerItem>>(new Map());
let popSeq = 0;
let laneSeq = 0;
let audioCtx: AudioContext | null = null;
let masterGain: GainNode | null = null;
let soundBuffers: { up: AudioBuffer; down: AudioBuffer } | null = null;
let soundBakePromise: Promise<void> | null = null;
const soundQueue: Array<{ dir: 1 | -1; playAt: number }> = [];
let audioUnlockTimer: number | null = null;
const audioUnlockHandlers: Array<[string, EventListener]> = [];
const LANE_WEIGHTS = [0, 0.36, -0.36, 0.68, -0.68, 0.18, -0.18];

function scoreQualifies(score: number) {
  if (!props.design.scoreLimitEnabled) return true;
  return Number(score) >= Number(props.design.scoreLimit ?? 1);
}

function onBar(item: Pick<TickerItem, "score" | "visible">) {
  return scoreQualifies(item.score) && item.visible !== false;
}

/** Highest score first (numeric), then name — only names on the bar */
const orderedItems = computed(() => {
  return props.items.filter(onBar).sort((a, b) => {
    const ds = Number(b.score) - Number(a.score);
    if (ds !== 0) return ds;
    return String(a.name).localeCompare(String(b.name), "ar");
  });
});

/** One group’s worth of names, repeated until the strip stays full */
const loopItems = computed(() => {
  const src = orderedItems.value;
  if (!src.length) return [];
  const times = Math.max(1, fillTimes.value);
  const out: typeof src = [];
  for (let i = 0; i < times; i++) out.push(...src);
  return out;
});

function setGroupRef(el: Element | ComponentPublicInstance | null) {
  if (el instanceof HTMLElement) groupEl.value = el;
}

function ensureAudio() {
  if (!import.meta.client) return null;
  const AC =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AC) return null;
  if (!audioCtx) {
    audioCtx = new AC();
    masterGain = audioCtx.createGain();
    masterGain.gain.value = 1;
    masterGain.connect(audioCtx.destination);
  }
  return audioCtx;
}

/** Bake up/down blips once into AudioBuffers (stay in memory). */
async function bakeSoundBuffers(ctx: AudioContext) {
  if (soundBuffers) return;
  if (soundBakePromise) {
    await soundBakePromise;
    return;
  }

  soundBakePromise = (async () => {
    const sr = ctx.sampleRate;
    const Offline =
      window.OfflineAudioContext ||
      (
        window as unknown as {
          webkitOfflineAudioContext?: typeof OfflineAudioContext;
        }
      ).webkitOfflineAudioContext;
    if (!Offline) {
      soundBuffers = {
        up: synthesizeToneBuffer(ctx, 1),
        down: synthesizeToneBuffer(ctx, -1),
      };
      return;
    }

    async function renderDir(dir: 1 | -1) {
      const offline = new Offline(1, Math.ceil(sr * 0.32), sr);
      const t0 = 0;
      const osc = offline.createOscillator();
      const gain = offline.createGain();
      if (dir > 0) {
        osc.type = "triangle";
        osc.connect(gain);
        gain.connect(offline.destination);
        osc.frequency.setValueAtTime(520, t0);
        osc.frequency.exponentialRampToValueAtTime(880, t0 + 0.12);
        gain.gain.setValueAtTime(0.0001, t0);
        gain.gain.exponentialRampToValueAtTime(0.22, t0 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.28);
      } else {
        const filter = offline.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.setValueAtTime(900, t0);
        osc.type = "square";
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(offline.destination);
        osc.frequency.setValueAtTime(220, t0);
        osc.frequency.setValueAtTime(165, t0 + 0.11);
        gain.gain.setValueAtTime(0.0001, t0);
        gain.gain.exponentialRampToValueAtTime(0.12, t0 + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.04, t0 + 0.1);
        gain.gain.exponentialRampToValueAtTime(0.12, t0 + 0.12);
        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.28);
      }
      osc.start(t0);
      osc.stop(t0 + 0.3);
      return offline.startRendering();
    }

    const [up, down] = await Promise.all([renderDir(1), renderDir(-1)]);
    soundBuffers = { up, down };
  })();

  try {
    await soundBakePromise;
  } finally {
    soundBakePromise = null;
  }
}

/** Fallback PCM if OfflineAudioContext is missing. */
function synthesizeToneBuffer(ctx: AudioContext, dir: 1 | -1) {
  const sr = ctx.sampleRate;
  const dur = 0.28;
  const len = Math.max(1, Math.floor(sr * dur));
  const buf = ctx.createBuffer(1, len, sr);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    const t = i / sr;
    let amp = 1;
    if (t < 0.02) amp = t / 0.02;
    else if (t > dur - 0.08) amp = Math.max(0, (dur - t) / 0.08);
    if (dir > 0) {
      const f = 520 + Math.min(1, t / 0.12) * 360;
      data[i] = Math.sin(2 * Math.PI * f * t) * amp * 0.22;
    } else {
      const f = t < 0.11 ? 220 : 165;
      data[i] = (Math.sin(2 * Math.PI * f * t) > 0 ? 1 : -1) * amp * 0.1;
    }
  }
  return buf;
}

async function unlockAudio() {
  const ctx = ensureAudio();
  if (!ctx) return false;
  try {
    if (ctx.state === "suspended") await ctx.resume();
  } catch {
    return false;
  }
  await bakeSoundBuffers(ctx);
  if (!soundBuffers || !masterGain) return false;

  // Silent one-sample tick — keeps OBS / Chromium audio path awake
  try {
    const silent = ctx.createBuffer(1, 1, ctx.sampleRate);
    const tick = ctx.createBufferSource();
    tick.buffer = silent;
    tick.connect(masterGain);
    tick.start(0);
  } catch {
    /* ignore */
  }

  flushSoundQueue();
  return ctx.state === "running" && !!soundBuffers;
}

function flushSoundQueue() {
  if (!audioCtx || !soundBuffers || audioCtx.state !== "running") return;
  const now = performance.now();
  const pending = soundQueue.splice(0, soundQueue.length);
  for (const item of pending) {
    startBufferedSound(item.dir, Math.max(0, item.playAt - now));
  }
}

function startBufferedSound(dir: 1 | -1, delayMs: number) {
  const ctx = audioCtx;
  const buffers = soundBuffers;
  const gain = masterGain;
  if (!ctx || !buffers || !gain || ctx.state !== "running") return false;
  const src = ctx.createBufferSource();
  src.buffer = dir > 0 ? buffers.up : buffers.down;
  src.connect(gain);
  const when = ctx.currentTime + Math.max(0, delayMs) / 1000;
  try {
    src.start(when);
  } catch {
    return false;
  }
  return true;
}

/** Gap so consecutive beeps stay audible (~one blip length). */
const SOUND_GAP_MS = 320;

/**
 * Play cached up/down blip. Queues in memory if AudioContext is still locked
 * (common on first OBS load), then flushes once audio unlocks.
 */
function playScoreSound(delta: number, delayMs = 0) {
  if (!delta || props.preview) return;
  const dir: 1 | -1 = delta > 0 ? 1 : -1;
  const playAt = performance.now() + Math.max(0, delayMs);

  void (async () => {
    const ready = await unlockAudio();
    if (
      ready &&
      startBufferedSound(dir, Math.max(0, playAt - performance.now()))
    ) {
      return;
    }
    soundQueue.push({ dir, playAt });
    // Cap queue so a long lock does not explode memory
    if (soundQueue.length > 40) soundQueue.splice(0, soundQueue.length - 40);
  })();
}

function bindAudioUnlock() {
  if (!import.meta.client) return;
  const unlock = () => {
    void unlockAudio();
  };
  for (const type of ["pointerdown", "keydown", "touchstart"] as const) {
    window.addEventListener(type, unlock, { passive: true });
    audioUnlockHandlers.push([type, unlock]);
  }
  document.addEventListener("visibilitychange", unlock);
  audioUnlockHandlers.push(["visibilitychange", unlock as EventListener]);
  // OBS browser sources often stay suspended until a delayed resume succeeds
  audioUnlockTimer = window.setInterval(() => {
    void unlockAudio();
  }, 2500);
}

function markEntering(id: string) {
  const next = new Set(enteringIds.value);
  next.add(id);
  enteringIds.value = next;
  window.setTimeout(() => {
    const cleared = new Set(enteringIds.value);
    cleared.delete(id);
    enteringIds.value = cleared;
  }, 800);
}

function nextLaneX(index: number, total: number) {
  const spread = Math.max(0, props.design.riseSpread || 0);
  if (total <= 1) {
    const weight = LANE_WEIGHTS[laneSeq++ % LANE_WEIGHTS.length] ?? 0;
    return weight * spread;
  }
  if (spread <= 0) return 0;
  return ((index / Math.max(1, total - 1)) - 0.5) * spread;
}

const RISE_HOLD_MS = 1000;

function riseStyle(pop: ScorePop) {
  const duration = Math.max(1200, props.design.riseDuration || 4200);
  return {
    "--rise-x": `${pop.x}vw`,
    "--rise-delay": `${pop.delay}ms`,
    "--rise-dur": `${duration}ms`,
    "--rise-hold": `${RISE_HOLD_MS}ms`,
    "--rise-total": `${duration + RISE_HOLD_MS}ms`,
    "--swing": String(pop.swing),
  } as Record<string, string>;
}

function formatRiseDelta(delta: number) {
  const n = Math.trunc(delta);
  if (n > 0) return `+${n}`;
  return String(n);
}

function clearPendingFlash(id: string) {
  if (!pendingFlash.value.has(id)) return;
  const next = new Map(pendingFlash.value);
  next.delete(id);
  pendingFlash.value = next;
}

function clearFlash(id: string) {
  const timer = flashTimers.get(id);
  if (timer) {
    window.clearTimeout(timer);
    flashTimers.delete(id);
  }
  if (!flashDirs.value.has(id)) return;
  const next = new Map(flashDirs.value);
  next.delete(id);
  flashDirs.value = next;
}

function dismissFlash(id: string) {
  clearFlash(id);
  clearPendingFlash(id);
}

function isCardOnScreen(id: string) {
  if (sceneState.value === "ready" && sceneRef.value) {
    return sceneRef.value.isCardOnScreen(id);
  }
  const wrap = wrapRef.value;
  if (!wrap || !import.meta.client) return false;
  const root = wrap.getBoundingClientRect();
  if (root.width < 2) return false;
  const nodes = wrap.querySelectorAll(`[data-veto-id="${CSS.escape(id)}"]`);
  for (const node of nodes) {
    const r = (node as HTMLElement).getBoundingClientRect();
    if (r.right > root.left + 2 && r.left < root.right - 2) return true;
  }
  return false;
}

function startFlash(id: string, dir: 1 | -1) {
  clearFlash(id);
  clearPendingFlash(id);
  const next = new Map(flashDirs.value);
  next.set(id, dir);
  flashDirs.value = next;
  const timer = window.setTimeout(() => {
    clearFlash(id);
  }, FLASH_HOLD_MS);
  flashTimers.set(id, timer);
  ensureFlashLoop();
}

/** Queue highlight; only shows once the card is visible in the scrolling wrap. */
function flashBar(id: string, dir: 1 | -1) {
  clearFlash(id);
  const next = new Map(pendingFlash.value);
  next.set(id, dir);
  pendingFlash.value = next;
  ensureFlashLoop();
}

function tickFlashVisibility() {
  flashRaf = 0;
  for (const id of [...pendingFlash.value.keys()]) {
    const dir = pendingFlash.value.get(id);
    if (dir && isCardOnScreen(id)) startFlash(id, dir);
  }
  for (const id of [...flashDirs.value.keys()]) {
    if (!isCardOnScreen(id)) clearFlash(id);
  }
  if (pendingFlash.value.size || flashDirs.value.size) {
    flashRaf = requestAnimationFrame(tickFlashVisibility);
  }
}

function ensureFlashLoop() {
  if (!import.meta.client) return;
  if (flashRaf) return;
  if (!pendingFlash.value.size && !flashDirs.value.size) return;
  flashRaf = requestAnimationFrame(tickFlashVisibility);
}

function pushScoreBurst(
  entries: Array<{
    id: string;
    name: string;
    score: number;
    delta: number;
    silent?: boolean;
    flashBar?: boolean;
  }>,
) {
  if (!entries.length) return;

  const stagger = Math.max(0, props.design.riseDelay || 0);
  const soundStep = Math.max(SOUND_GAP_MS, stagger);
  const duration = Math.max(1200, props.design.riseDuration || 4200);
  const mode = props.design.soundMode === "batch" ? "batch" : "each";

  if (!props.preview) {
    const audible = entries.filter((e) => !e.silent && e.delta);
    if (mode === "batch") {
      let at = 0;
      if (audible.some((e) => e.delta > 0)) {
        playScoreSound(1, at);
        at += SOUND_GAP_MS;
      }
      if (audible.some((e) => e.delta < 0)) {
        playScoreSound(-1, at);
      }
    }
  }

  let eachSoundIndex = 0;
  entries.forEach((entry, index) => {
    if (!props.preview && !entry.silent && mode === "each" && entry.delta) {
      playScoreSound(entry.delta, eachSoundIndex * soundStep);
      eachSoundIndex += 1;
    }
    const key = `${entry.id}-${++popSeq}`;
    const pop: ScorePop = {
      key,
      id: entry.id,
      name: entry.name,
      score: entry.score,
      delta: entry.delta,
      x: nextLaneX(index, entries.length),
      delay: index * stagger,
      swing: index % 2 === 0 ? 1 : -1,
    };
    scorePops.value = [...scorePops.value, pop];

    if (entry.flashBar && entry.delta) {
      flashBar(entry.id, entry.delta > 0 ? 1 : -1);
    }

    window.setTimeout(() => {
      scorePops.value = scorePops.value.filter((p) => p.key !== key);
    }, duration + RISE_HOLD_MS + pop.delay + 80);
  });
}

function syncScoreChanges(next: TickerItem[]) {
  const known = prevItems.value;

  if (known.size === 0) {
    prevItems.value = new Map(next.map((i) => [i.id, { ...i }]));
    return;
  }

  const nextById = new Map(next.map((i) => [i.id, i]));
  const burst: Array<{
    id: string;
    name: string;
    score: number;
    delta: number;
    silent?: boolean;
    flashBar?: boolean;
  }> = [];

  const ids = new Set([...known.keys(), ...nextById.keys()]);

  for (const id of ids) {
    const prev = known.get(id);
    const cur = nextById.get(id);
    const was = prev ? onBar(prev) : false;
    const now = cur ? onBar(cur) : false;

    if (!was && now && cur) {
      // Score brought them onto the bar — rise. Visibility-only show — silent.
      const fromScore = !prev || !scoreQualifies(prev.score);
      if (fromScore) {
        markEntering(cur.id);
        const delta = Number(cur.score) - Number(prev?.score ?? 0);
        burst.push({
          id: cur.id,
          name: cur.name,
          score: cur.score,
          delta: delta === 0 ? Math.max(1, Number(cur.score) || 1) : delta,
          flashBar: true,
        });
      }
      continue;
    }

    if (was && now && prev && cur && Number(prev.score) !== Number(cur.score)) {
      const delta = Number(cur.score) - Number(prev.score);
      burst.push({
        id: cur.id,
        name: cur.name,
        score: cur.score,
        delta,
        flashBar: true,
      });
      continue;
    }

    if (was && !now && prev) {
      dismissFlash(prev.id);
      // Score dropped off (e.g. to 0 while zeros are hidden) → decrease rise + sound.
      // Visibility-only hide → no rise/sound.
      const scoreDroppedOff =
        !!cur &&
        scoreQualifies(prev.score) &&
        !scoreQualifies(cur.score);
      if (scoreDroppedOff) {
        const delta = Number(cur.score) - Number(prev.score);
        burst.push({
          id: prev.id,
          name: prev.name,
          score: cur.score,
          delta: delta === 0 ? -1 : delta,
        });
      }
    }
  }

  pushScoreBurst(burst);
  prevItems.value = new Map(next.map((i) => [i.id, { ...i }]));
}

const rootStyle = computed(() => {
  const d = props.design;
  return {
    "--vt-h": `${d.barHeight}px`,
    "--vt-font": `${d.fontSize}px`,
    "--vt-title-font": `${d.titleFontSize}px`,
    "--vt-gap": `${d.itemGap}px`,
    "--vt-name": d.nameColor,
    "--vt-title-color": d.titleColor,
    "--vt-title-bg": d.titleBg,
    "--vt-score-color": d.scoreColor,
    "--vt-score-bg": d.scoreBg,
    "--vt-score-radius": `${d.scoreRadius}px`,
    "--vt-accent": d.accentColor,
    "--vt-bar-start": d.barBgStart,
    "--vt-bar-end": d.barBgEnd,
    "--rise-end": props.preview
      ? "232px"
      : "calc(100vh - var(--vt-h, 96px) + 1.5rem)",
  } as Record<string, string>;
});

const trackStyle = computed(() => {
  if (!shouldScroll.value) return undefined;
  return {
    animationDuration: `${durationSec.value}s`,
  } as Record<string, string>;
});

async function measure() {
  await nextTick();
  const wrap = wrapRef.value;
  const group = groupEl.value;

  if (!wrap || !group || !orderedItems.value.length) {
    copies.value = 1;
    fillTimes.value = 1;
    shouldScroll.value = false;
    return;
  }

  const wrapW = wrap.clientWidth;
  const packedW = Math.max(1, group.offsetWidth);
  const oneSetW = packedW / Math.max(1, fillTimes.value);

  if (!wrapW || oneSetW < 8) {
    shouldScroll.value = false;
    copies.value = 1;
    return;
  }

  const force = props.preview && props.design.forceScroll;
  const needsScroll = force || oneSetW > wrapW + 1;

  if (!needsScroll) {
    if (fillTimes.value !== 1) {
      fillTimes.value = 1;
      await nextTick();
    }
    copies.value = 1;
    shouldScroll.value = false;
    return;
  }

  copies.value = 2;
  const times = Math.max(1, Math.ceil(wrapW / oneSetW));
  if (times !== fillTimes.value) {
    fillTimes.value = times;
    await nextTick();
  }

  const groupW = Math.max(1, (groupEl.value ?? group).offsetWidth);
  const speed = Math.max(10, props.design.scrollSpeed || 55);
  durationSec.value = Math.max(8, groupW / speed);
  shouldScroll.value = true;
}

let resizeObserver: ResizeObserver | null = null;

onMounted(() => {
  sceneMounted.value = true;
  prevItems.value = new Map(props.items.map((i) => [i.id, { ...i }]));
  bindAudioUnlock();
  void unlockAudio();
  void measure();
  if (wrapRef.value && typeof ResizeObserver !== "undefined") {
    resizeObserver = new ResizeObserver(() => {
      void measure();
    });
    resizeObserver.observe(wrapRef.value);
  }
});

onBeforeUnmount(() => {
  resizeObserver?.disconnect();
  resizeObserver = null;
  if (flashRaf) {
    cancelAnimationFrame(flashRaf);
    flashRaf = 0;
  }
  for (const id of [...flashTimers.keys()]) clearFlash(id);
  pendingFlash.value = new Map();
  if (audioUnlockTimer) {
    window.clearInterval(audioUnlockTimer);
    audioUnlockTimer = null;
  }
  for (const [type, handler] of audioUnlockHandlers) {
    if (type === "visibilitychange") {
      document.removeEventListener(type, handler);
    } else {
      window.removeEventListener(type, handler);
    }
  }
  audioUnlockHandlers.length = 0;
  soundQueue.length = 0;
  soundBuffers = null;
  masterGain = null;
  if (audioCtx) {
    void audioCtx.close();
    audioCtx = null;
  }
});

watch(
  () => props.items,
  (next) => {
    syncScoreChanges(next);
    void measure();
  },
  { deep: true },
);

watch(orderedItems, (items) => {
  const onBarIds = new Set(items.map((i) => i.id));
  for (const id of [...flashDirs.value.keys(), ...pendingFlash.value.keys()]) {
    if (!onBarIds.has(id)) dismissFlash(id);
  }
  void measure();
});

watch(
  () => props.design,
  () => {
    void measure();
  },
  { deep: true },
);

function demoRise() {
  const src = orderedItems.value.slice(0, 5);
  if (!src.length) return;
  pushScoreBurst(
    src.map((item, index) => {
      const up = index % 2 === 0;
      return {
        id: item.id,
        name: item.name,
        score: item.score,
        delta: up ? 1 : -1,
      };
    }),
  );
}

defineExpose({ demoRise });
</script>

<style scoped>
.veto-ticker {
  --vt-glow: color-mix(in srgb, var(--vt-accent, #ff2938) 65%, transparent);
  --vt-card-h: calc(var(--vt-font, 26px) * 2.05);
  --vt-card-w: calc(var(--vt-font, 26px) * 10.1);
  position: relative;
  width: 100%;
  pointer-events: none;
}

.veto-ticker--preview {
  pointer-events: auto;
}

/*
  Figma ZAT_Veto_Ticker 1 — 1920×96
  bar 0,12 1920×74 | tip 0,14 112×66 | cards y=23 h=51 | title 1403,8 511×78
*/
.veto-ticker__frame {
  --vt-title-box-h: calc(var(--vt-title-font, 30px) * 2.6);
  --vt-title-box-w: max(
    calc(var(--vt-title-font, 30px) * 13.5),
    11rem
  );
  --vt-card-h: calc(var(--vt-font, 26px) * 2.05);
  --vt-card-w: calc(var(--vt-font, 26px) * 10.1);
  position: relative;
  width: 100%;
  height: max(var(--vt-h, 96px), calc(var(--vt-title-box-h) + 12px));
  overflow: visible;
}

.veto-ticker__frame--hidden {
  visibility: hidden;
}

.veto-ticker__frame--hidden .veto-ticker__track--scroll {
  animation-play-state: paused;
}

.veto-ticker__scene--obs {
  position: fixed;
  inset: 0;
  z-index: 1;
}

.veto-ticker__scene--preview {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: calc(100% + 240px);
  z-index: 1;
}

.veto-ticker__bar-bg {
  position: absolute;
  z-index: 0;
  left: 0;
  top: calc(100% * 12 / 96);
  width: 100%;
  height: calc(100% * 74 / 96);
  object-fit: fill;
  pointer-events: none;
  filter: drop-shadow(
    0 calc(100% * 8 / 96) calc(100% * 18 / 96)
      color-mix(in srgb, var(--vt-accent, #ff2938) 30%, transparent)
  );
}

.veto-ticker__tip {
  position: absolute;
  z-index: 4;
  left: 0;
  top: calc(100% * 14 / 96);
  width: calc(100% * 112 / 1920);
  height: calc(100% * 66 / 96);
  object-fit: fill;
  pointer-events: none;
  filter: drop-shadow(0 0 14px var(--vt-glow));
}

.veto-ticker__title {
  position: absolute;
  z-index: 5;
  right: 0;
  left: auto;
  top: 50%;
  translate: 0 -50%;
  width: var(--vt-title-box-w);
  height: var(--vt-title-box-h);
  display: flex;
  align-items: center;
  justify-content: center;
  pointer-events: none;
}

.veto-ticker__title-bg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: fill;
  pointer-events: none;
  filter: drop-shadow(0 0 12px color-mix(in srgb, var(--vt-accent, #ff2938) 38%, transparent));
}

.veto-ticker__title-text {
  position: relative;
  z-index: 1;
  padding-inline: 12% 8%;
  font-size: var(--vt-title-font, 30px);
  font-weight: 800;
  line-height: 1.25;
  white-space: nowrap;
  color: var(--vt-title-color, #ffffff);
  text-shadow: 0 1px 2px rgb(0 0 0 / 75%);
}

/* cards band — height follows name font; width leaves room for title */
.veto-ticker__track-wrap {
  position: absolute;
  z-index: 3;
  left: calc(100% * 112 / 1920);
  right: var(--vt-title-box-w);
  top: 50%;
  translate: 0 -50%;
  width: auto;
  height: calc(var(--vt-card-h) + 6px);
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: flex-end;
}

.veto-ticker__track-wrap--scroll {
  justify-content: flex-start;
}

.veto-ticker__track {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: row;
  flex-wrap: nowrap;
  height: 100%;
  width: max-content;
  will-change: transform;
}

.veto-ticker__track--scroll {
  animation-name: veto-marquee;
  animation-timing-function: linear;
  animation-iteration-count: infinite;
  animation-fill-mode: none;
}

.veto-ticker__group {
  display: flex;
  flex: 0 0 auto;
  flex-direction: row-reverse;
  align-items: stretch;
  height: 100%;
  gap: var(--vt-gap, 0px);
  white-space: nowrap;
}

.veto-ticker__item {
  position: relative;
  z-index: 2;
  display: inline-flex;
  align-items: stretch;
  height: var(--vt-card-h);
  width: var(--vt-card-w);
  min-width: var(--vt-card-w);
  flex: 0 0 auto;
  font-size: var(--vt-font, 26px);
  font-weight: 700;
  overflow: visible;
  transition: filter 0.7s ease;
}

.veto-ticker__item--enter {
  animation: veto-card-enter 0.75s ease-out;
}

.veto-ticker__card-bg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: fill;
  pointer-events: none;
  filter: drop-shadow(0 2px 4px rgb(0 0 0 / 65%));
}

.veto-ticker__item-body {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 0.45em;
  width: 100%;
  height: 100%;
  /* number on left, name fills the rest */
  padding: 0 1.35em 0 0.55em;
  box-sizing: border-box;
  overflow: visible;
}

.veto-ticker__name {
  flex: 1 1 auto;
  min-width: 0;
  color: var(--vt-name, #ffffff);
  font-weight: 800;
  font-size: 1em;
  line-height: 1.35;
  text-align: center;
  white-space: nowrap;
  overflow: visible;
  text-shadow: 0 1px 2px rgb(0 0 0 / 75%);
}

/* Figma score plate — fixed on the left */
.veto-ticker__score-wrap {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 74.5%;
  aspect-ratio: 48 / 38;
  flex: 0 0 auto;
  align-self: center;
  order: 0;
  overflow: hidden;
  border-radius: var(--vt-score-radius, 999px);
  background: var(--vt-score-bg, #0a0a0a);
}

.veto-ticker__score-bg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: fill;
  pointer-events: none;
}

.veto-ticker__score {
  position: relative;
  z-index: 1;
  color: var(--vt-score-color, #ffffff);
  font-weight: 800;
  font-size: 1.2em;
  font-variant-numeric: tabular-nums;
  line-height: 1.2;
  text-shadow: 0 1px 1px rgb(0 0 0 / 80%);
  transition: color 0.55s ease;
}

.veto-ticker__item--flash-up {
  filter: drop-shadow(0 0 10px rgb(74 222 128 / 35%))
    drop-shadow(0 0 3px rgb(74 222 128 / 28%));
}

.veto-ticker__item--flash-down {
  filter: drop-shadow(0 0 10px rgb(248 113 113 / 35%))
    drop-shadow(0 0 3px rgb(248 113 113 / 28%));
}

.veto-ticker__item--flash-up .veto-ticker__score {
  color: #86efac;
  animation: veto-score-pulse 1.1s ease-in-out;
}

.veto-ticker__item--flash-down .veto-ticker__score {
  color: #fca5a5;
  animation: veto-score-pulse 1.1s ease-in-out;
}

.veto-ticker__fx {
  position: fixed;
  inset: 0;
  z-index: 9999;
  pointer-events: none;
  overflow: hidden;
}

.veto-ticker__fx--preview {
  position: absolute;
  inset: auto;
  left: 0;
  right: 0;
  bottom: 100%;
  height: 240px;
  z-index: 20;
}

.veto-ticker__rise {
  position: absolute;
  left: 50%;
  bottom: var(--vt-h, 96px);
  z-index: 1;
  width: max-content;
  opacity: 0;
  transform: translate3d(calc(-50% + var(--rise-x, 0vw)), 10px, 0);
  /* Appear at bottom-center → pause ~1s (swinging) → climb */
  animation-name: veto-name-appear, veto-name-rise;
  animation-duration: 0.45s, var(--rise-dur, 4200ms);
  animation-delay: var(--rise-delay, 0ms),
    calc(var(--rise-delay, 0ms) + var(--rise-hold, 1000ms));
  animation-timing-function: ease-out, cubic-bezier(0.33, 0.08, 0.6, 0.96);
  animation-fill-mode: both, forwards;
  will-change: transform, opacity;
}

.veto-ticker__fx--preview .veto-ticker__rise {
  bottom: 0.2rem;
}

.veto-ticker__rise-card {
  position: relative;
  display: inline-flex;
  align-items: stretch;
  height: var(--vt-card-h, 52px);
  width: var(--vt-card-w, 264px);
  font-size: var(--vt-font, 26px);
  font-weight: 700;
  /* Long string: rotation alone makes the ~220px arc */
  transform-origin: 50% -1350%;
  animation: veto-name-swing var(--rise-total, 5200ms) var(--rise-delay, 0ms)
    linear both;
  will-change: transform;
}

.veto-ticker__rise-bg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: fill;
  pointer-events: none;
  filter: drop-shadow(0 8px 16px rgb(0 0 0 / 65%))
    drop-shadow(0 0 12px var(--rise-glow, var(--vt-glow, #ff2938)));
}

.veto-ticker__rise-body {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 0.45em;
  width: 100%;
  height: 100%;
  padding: 0 1.35em 0 0.55em;
  box-sizing: border-box;
}

.veto-ticker__rise-name {
  flex: 1 1 auto;
  min-width: 0;
  color: var(--rise-ink, var(--vt-name, #ffffff));
  font-weight: 800;
  text-align: center;
  white-space: nowrap;
  text-shadow:
    0 2px 8px rgb(0 0 0 / 90%),
    0 0 12px var(--rise-glow, rgb(0 0 0 / 70%));
}

.veto-ticker__rise-score {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 1.85em;
  color: var(--rise-ink, var(--vt-score-color, #ffffff));
  font-weight: 900;
  font-size: 1.15em;
  font-variant-numeric: tabular-nums;
  letter-spacing: 0.02em;
  text-shadow:
    0 1px 1px rgb(0 0 0 / 80%),
    0 0 10px var(--rise-glow, transparent);
}

.veto-ticker__rise--up {
  --rise-glow: #22c55e;
  --rise-ink: #bbf7d0;
}

.veto-ticker__rise--down {
  --rise-glow: #ef4444;
  --rise-ink: #fecaca;
}

.veto-ticker__empty {
  position: relative;
  z-index: 1;
  padding-inline: 1rem;
  font-size: calc(var(--vt-font, 22px) * 0.85);
  opacity: 0.8;
  color: #ffffff;
}

/*
  Track = [group A][group A clone], LTR.
  -50% → 0 = left-to-right motion; a full group always sits in view.
*/
@keyframes veto-marquee {
  from {
    transform: translate3d(-50%, 0, 0);
  }
  to {
    transform: translate3d(0, 0, 0);
  }
}

@keyframes veto-card-enter {
  from {
    opacity: 0;
    transform: scale(0.45);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}

@keyframes veto-score-pulse {
  0% {
    transform: scale(1);
  }
  40% {
    transform: scale(1.08);
  }
  100% {
    transform: scale(1);
  }
}


@keyframes veto-name-appear {
  from {
    opacity: 0;
    transform: translate3d(calc(-50% + var(--rise-x, 0vw)), 14px, 0);
  }
  to {
    opacity: 1;
    transform: translate3d(calc(-50% + var(--rise-x, 0vw)), 0, 0);
  }
}

/* Starts after the 1s bottom pause — swing keeps going the whole time */
@keyframes veto-name-rise {
  0% {
    opacity: 1;
    transform: translate3d(calc(-50% + var(--rise-x, 0vw)), 0, 0);
  }
  82% {
    opacity: 1;
    transform: translate3d(
        calc(-50% + var(--rise-x, 0vw)),
        calc(var(--rise-end) * -0.82),
        0
      );
  }
  100% {
    opacity: 0;
    transform: translate3d(
        calc(-50% + var(--rise-x, 0vw)),
        calc(var(--rise-end) * -1),
        0
      );
  }
}

/*
  Real pendulum: rotate on a long string (arc, not a slide).
  Even beat, sine ease (slow at peaks, fast through the middle),
  amplitude damps 16° → 0 (~220px → 0).
*/
@keyframes veto-name-swing {
  0% {
    transform: rotate(0deg);
    animation-timing-function: cubic-bezier(0.15, 0.8, 0.22, 1);
  }
  14% {
    transform: rotate(calc(var(--swing, 1) * -16deg));
    animation-timing-function: cubic-bezier(0.37, 0, 0.63, 1);
  }
  28% {
    transform: rotate(calc(var(--swing, 1) * 11deg));
    animation-timing-function: cubic-bezier(0.37, 0, 0.63, 1);
  }
  42% {
    transform: rotate(calc(var(--swing, 1) * -7.2deg));
    animation-timing-function: cubic-bezier(0.37, 0, 0.63, 1);
  }
  56% {
    transform: rotate(calc(var(--swing, 1) * 4.4deg));
    animation-timing-function: cubic-bezier(0.37, 0, 0.63, 1);
  }
  70% {
    transform: rotate(calc(var(--swing, 1) * -2.6deg));
    animation-timing-function: cubic-bezier(0.37, 0, 0.63, 1);
  }
  84% {
    transform: rotate(calc(var(--swing, 1) * 1.2deg));
    animation-timing-function: cubic-bezier(0.37, 0, 0.63, 1);
  }
  100% {
    transform: rotate(0deg);
  }
}

@media (prefers-reduced-motion: reduce) {
  .veto-ticker__track--scroll {
    animation: none;
  }

  .veto-ticker__item--flash-up,
  .veto-ticker__item--flash-down,
  .veto-ticker__item--flash-up .veto-ticker__score,
  .veto-ticker__item--flash-down .veto-ticker__score,
  .veto-ticker__item--enter,
  .veto-ticker__rise,
  .veto-ticker__rise-card {
    animation: none;
  }

  .veto-ticker__rise {
    opacity: 0;
  }
}
</style>
