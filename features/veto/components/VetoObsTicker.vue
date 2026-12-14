<template>
  <div
    class="veto-ticker"
    :class="{ 'veto-ticker--preview': preview }"
    :style="rootStyle"
  >
    <!-- Figma canvas 1920×96 — all slots use design-space percentages -->
    <div class="veto-ticker__frame">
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
              :class="{
                'veto-ticker__item--pulse': pulsingIds.has(item.id),
                'veto-ticker__item--enter': enteringIds.has(item.id),
                'veto-ticker__item--leave': leavingIds.has(item.id),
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
        <div v-else class="veto-ticker__empty">لا أسماء بنقاط حالياً</div>
      </div>
    </div>

    <div class="veto-ticker__fx" aria-hidden="true">
      <div
        v-for="pop in scorePops"
        :key="pop.key"
        class="veto-ticker__pop"
        :class="
          pop.delta > 0 ? 'veto-ticker__pop--up' : 'veto-ticker__pop--down'
        "
      >
        <span class="veto-ticker__pop-name">{{ pop.name }}</span>
        <span class="veto-ticker__pop-delta">
          {{ pop.delta > 0 ? `+${pop.delta}` : pop.delta }}
        </span>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
import type { VetoObsDesign } from "~/features/veto/types/obsDesign";
import type { VetoEntry } from "~/composables/useVetoEntries";

const props = withDefaults(
  defineProps<{
    design: VetoObsDesign;
    items: Pick<VetoEntry, "id" | "name" | "score">[];
    preview?: boolean;
  }>(),
  { preview: false },
);

type ScorePop = {
  key: string;
  id: string;
  name: string;
  delta: number;
};

type TickerItem = Pick<VetoEntry, "id" | "name" | "score">;

const wrapRef = ref<HTMLElement | null>(null);
const groupEl = ref<HTMLElement | null>(null);
const shouldScroll = ref(false);
/** Exactly two identical groups → CSS -50% loop stays seamless */
const copies = ref(2);
/** Repeat the name list inside each group until it fills the bar */
const fillTimes = ref(1);
const durationSec = ref(20);
const scorePops = ref<ScorePop[]>([]);
const pulsingIds = ref<Set<string>>(new Set());
const enteringIds = ref<Set<string>>(new Set());
const leavingIds = ref<Set<string>>(new Set());
const leavingItems = ref<TickerItem[]>([]);
const prevScores = ref<Map<string, number>>(new Map());
const prevItems = ref<Map<string, TickerItem>>(new Map());
let popSeq = 0;
let audioCtx: AudioContext | null = null;

/** Highest score first (numeric), then name — include cards animating out */
const orderedItems = computed(() => {
  const live = new Set(props.items.map((i) => i.id));
  const extra = leavingItems.value.filter((i) => !live.has(i.id));
  return [...props.items, ...extra].sort((a, b) => {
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
  if (!audioCtx) audioCtx = new AC();
  if (audioCtx.state === "suspended") void audioCtx.resume();
  return audioCtx;
}

/** Short synth blip — up = bright, down = low */
function playScoreSound(delta: number) {
  if (!delta || props.preview) return;
  const ctx = ensureAudio();
  if (!ctx) return;

  const t0 = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.connect(gain);
  gain.connect(ctx.destination);

  if (delta > 0) {
    osc.type = "triangle";
    osc.frequency.setValueAtTime(520, t0);
    osc.frequency.exponentialRampToValueAtTime(880, t0 + 0.12);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(0.22, t0 + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.28);
    osc.start(t0);
    osc.stop(t0 + 0.3);
  } else {
    // Two muted square beeps (different from the bright up-chirp)
    osc.disconnect();
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(900, t0);
    osc.type = "square";
    osc.connect(filter);
    filter.connect(gain);
    osc.frequency.setValueAtTime(220, t0);
    osc.frequency.setValueAtTime(165, t0 + 0.11);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(0.12, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.04, t0 + 0.1);
    gain.gain.exponentialRampToValueAtTime(0.12, t0 + 0.12);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.28);
    osc.start(t0);
    osc.stop(t0 + 0.3);
  }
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

function markLeaving(item: TickerItem) {
  const next = new Set(leavingIds.value);
  next.add(item.id);
  leavingIds.value = next;
  if (!leavingItems.value.some((row) => row.id === item.id)) {
    leavingItems.value = [...leavingItems.value, { ...item, score: 0 }];
  }
  window.setTimeout(() => {
    const cleared = new Set(leavingIds.value);
    cleared.delete(item.id);
    leavingIds.value = cleared;
    leavingItems.value = leavingItems.value.filter((row) => row.id !== item.id);
  }, 800);
}

function pushScorePop(id: string, name: string, delta: number) {
  if (!delta || props.preview) return;
  playScoreSound(delta);
  const key = `${id}-${++popSeq}`;
  scorePops.value = [...scorePops.value, { key, id, name, delta }];
  const next = new Set(pulsingIds.value);
  next.add(id);
  pulsingIds.value = next;

  window.setTimeout(() => {
    scorePops.value = scorePops.value.filter((p) => p.key !== key);
  }, 2400);
  window.setTimeout(() => {
    const cleared = new Set(pulsingIds.value);
    cleared.delete(id);
    pulsingIds.value = cleared;
  }, 1100);
}

function syncScoreChanges(next: TickerItem[]) {
  const map = prevScores.value;
  const known = prevItems.value;

  if (map.size === 0) {
    prevScores.value = new Map(next.map((i) => [i.id, i.score]));
    prevItems.value = new Map(next.map((i) => [i.id, { ...i }]));
    return;
  }

  const nextIds = new Set(next.map((i) => i.id));

  for (const item of next) {
    const prev = map.get(item.id);
    if (prev === undefined) {
      // 0 → 1 (or new on the bar): appear
      markEntering(item.id);
      pushScorePop(item.id, item.name, Math.max(1, item.score));
    } else if (prev !== item.score) {
      pushScorePop(item.id, item.name, item.score - prev);
    }
  }

  for (const [id, score] of map) {
    if (!nextIds.has(id) && Number(score) >= 1) {
      const last = known.get(id) ?? { id, name: "", score };
      markLeaving(last);
      pushScorePop(last.id, last.name, -Math.max(1, Number(score)));
    }
  }

  prevScores.value = new Map(next.map((i) => [i.id, i.score]));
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
  } as Record<string, string>;
});

const trackStyle = computed(() => {
  if (!shouldScroll.value) return undefined;
  return {
    animationDuration: `${durationSec.value}s`,
  } as Record<string, string>;
});

async function measure() {
  copies.value = 2;
  await nextTick();
  const wrap = wrapRef.value;
  const group = groupEl.value;

  if (!wrap || !group || !orderedItems.value.length) {
    shouldScroll.value = false;
    return;
  }

  const wrapW = wrap.clientWidth;
  const n = Math.max(1, orderedItems.value.length);
  const packedW = Math.max(1, group.offsetWidth);
  const oneSetW = packedW / Math.max(1, fillTimes.value);

  if (!wrapW || oneSetW < 8) {
    shouldScroll.value = false;
    return;
  }

  // Repeat names until one group is at least as wide as the visible strip
  const times = Math.max(1, Math.ceil(wrapW / oneSetW));
  if (times !== fillTimes.value) {
    fillTimes.value = times;
    await nextTick();
  }

  const groupW = Math.max(1, (groupEl.value ?? group).offsetWidth);
  const speed = Math.max(10, props.design.scrollSpeed || 55);
  durationSec.value = Math.max(8, groupW / speed);
  shouldScroll.value = n > 0;
}

let resizeObserver: ResizeObserver | null = null;

onMounted(() => {
  prevScores.value = new Map(props.items.map((i) => [i.id, i.score]));
  // Warm audio context when possible (OBS / click)
  ensureAudio();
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

watch(orderedItems, () => {
  void measure();
});

watch(
  () => props.design,
  () => {
    void measure();
  },
  { deep: true },
);
</script>

<style scoped>
.veto-ticker {
  --vt-glow: color-mix(in srgb, var(--vt-accent, #ff2938) 65%, transparent);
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
}

.veto-ticker__item--enter {
  animation: veto-card-enter 0.75s ease-out;
}

.veto-ticker__item--leave {
  animation: veto-card-leave 0.75s ease-in forwards;
  pointer-events: none;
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
}

.veto-ticker__item--pulse .veto-ticker__score {
  animation: veto-score-pulse 1.1s ease-out;
}

.veto-ticker__fx {
  position: absolute;
  inset-inline: 0;
  bottom: calc(100% + 0.35rem);
  z-index: 20;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.35rem;
  pointer-events: none;
}

.veto-ticker__pop {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  padding: 0.28rem 0.75rem;
  border-radius: 6px;
  background: rgb(12 13 16 / 88%);
  border: 1px solid var(--vt-accent, #ff2938);
  box-shadow: 0 0 14px var(--vt-glow);
  animation: veto-score-pop 2.3s ease-out forwards;
  white-space: nowrap;
}

.veto-ticker__pop-name {
  color: #f9f9fa;
  font-size: calc(var(--vt-font, 22px) * 0.85);
  font-weight: 700;
}

.veto-ticker__pop-delta {
  font-size: calc(var(--vt-font, 22px) * 1.05);
  font-weight: 900;
  font-variant-numeric: tabular-nums;
}

.veto-ticker__pop--up .veto-ticker__pop-delta {
  color: #4ade80;
}

.veto-ticker__pop--down .veto-ticker__pop-delta {
  color: #f87171;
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

@keyframes veto-card-leave {
  from {
    opacity: 1;
    transform: scale(1);
  }
  to {
    opacity: 0;
    transform: scale(0.45);
  }
}

@keyframes veto-score-pulse {
  0% {
    transform: scale(1);
  }
  30% {
    transform: scale(1.35);
  }
  100% {
    transform: scale(1);
  }
}

@keyframes veto-score-pop {
  0% {
    opacity: 0;
    transform: translateY(12px) scale(0.55);
  }
  12% {
    opacity: 1;
    transform: translateY(0) scale(1.2);
  }
  72% {
    opacity: 1;
    transform: translateY(-10px) scale(1);
  }
  100% {
    opacity: 0;
    transform: translateY(-36px) scale(0.92);
  }
}

@media (prefers-reduced-motion: reduce) {
  .veto-ticker__track--scroll {
    animation: none;
  }

  .veto-ticker__item--pulse .veto-ticker__score,
  .veto-ticker__item--enter,
  .veto-ticker__item--leave,
  .veto-ticker__pop {
    animation: none;
  }
}
</style>
