<template>
  <div
    class="veto-ticker"
    :class="{ 'veto-ticker--preview': preview }"
    :style="rootStyle"
  >
    <div class="veto-ticker__bar" dir="rtl">
      <div class="veto-ticker__title">
        <div class="veto-ticker__title-inner">
          <span class="veto-ticker__title-text">{{ design.title }}</span>
        </div>
      </div>
      <div class="veto-ticker__names">
        <div
          ref="wrapRef"
          class="veto-ticker__track-wrap"
          :class="{ 'veto-ticker__track-wrap--static': !shouldScroll }"
        >
          <span class="veto-ticker__bar-glow" aria-hidden="true">
            <span class="veto-ticker__bar-glow-blob" />
          </span>
          <div
            v-if="items.length"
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
                v-for="item in items"
                :key="`${loop}-${item.id}`"
                class="veto-ticker__item"
                :class="{ 'veto-ticker__item--pulse': pulsingIds.has(item.id) }"
              >
                <span class="veto-ticker__item-body">
                  <!-- score first in RTL → sits to the right of the name -->
                  <span class="veto-ticker__score">{{ item.score }}</span>
                  <span class="veto-ticker__name">{{ item.name }}</span>
                </span>
              </span>
            </div>
          </div>
          <div v-else class="veto-ticker__empty">لا أسماء بنقاط حالياً</div>
        </div>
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

const wrapRef = ref<HTMLElement | null>(null);
const groupEl = ref<HTMLElement | null>(null);
const shouldScroll = ref(false);
const copies = ref(1);
const durationSec = ref(20);
const shiftPx = ref(0);
const scorePops = ref<ScorePop[]>([]);
const pulsingIds = ref<Set<string>>(new Set());
const prevScores = ref<Map<string, number>>(new Map());
let popSeq = 0;

function setGroupRef(el: Element | ComponentPublicInstance | null) {
  groupEl.value = el instanceof HTMLElement ? el : null;
}

function pushScorePop(id: string, name: string, delta: number) {
  if (!delta || props.preview) return;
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

function syncScoreChanges(next: Pick<VetoEntry, "id" | "name" | "score">[]) {
  const map = prevScores.value;
  if (map.size === 0) {
    prevScores.value = new Map(next.map((i) => [i.id, i.score]));
    return;
  }
  for (const item of next) {
    const prev = map.get(item.id);
    if (prev !== undefined && prev !== item.score) {
      pushScorePop(item.id, item.name, item.score - prev);
    }
  }
  prevScores.value = new Map(next.map((i) => [i.id, i.score]));
}

const rootStyle = computed(() => {
  const d = props.design;
  return {
    "--vt-h": `${d.barHeight}px`,
    "--vt-font": `${d.fontSize}px`,
    "--vt-title-font": `${d.titleFontSize}px`,
    "--vt-gap": `${d.itemGap}px`,
    "--vt-bar-start": d.barBgStart,
    "--vt-bar-end": d.barBgEnd,
    "--vt-title-bg": d.titleBg,
    "--vt-title-color": d.titleColor,
    "--vt-name": d.nameColor,
    "--vt-score-bg": d.scoreBg,
    "--vt-score-color": d.scoreColor,
    "--vt-accent": d.accentColor,
  } as Record<string, string>;
});

const trackStyle = computed(() => {
  if (!shouldScroll.value) return undefined;
  return {
    animationDuration: `${durationSec.value}s`,
    "--veto-shift": `${shiftPx.value}px`,
  } as Record<string, string>;
});

async function measure() {
  await nextTick();
  const wrap = wrapRef.value;
  const group = groupEl.value;
  if (!wrap || !group || !props.items?.length) {
    shouldScroll.value = false;
    copies.value = 1;
    shiftPx.value = 0;
    return;
  }

  const wrapW = wrap.clientWidth;
  const groupW = group.scrollWidth;
  const speed = Math.max(10, props.design.scrollSpeed || 55);

  // Avoid exploding DOM when width is not ready yet (groupW ≈ 0).
  if (!wrapW || groupW < 8) {
    shouldScroll.value = false;
    copies.value = 1;
    shiftPx.value = 0;
    return;
  }

  if (!props.design.forceScroll && groupW <= wrapW + 4) {
    shouldScroll.value = false;
    copies.value = 1;
    shiftPx.value = 0;
    return;
  }

  const needed = Math.min(6, Math.max(2, Math.ceil((wrapW * 2) / groupW) + 1));
  copies.value = needed;
  shiftPx.value = groupW;
  durationSec.value = Math.max(8, groupW / speed);
  shouldScroll.value = true;
  await nextTick();
}

let resizeObserver: ResizeObserver | null = null;

onMounted(() => {
  prevScores.value = new Map(props.items.map((i) => [i.id, i.score]));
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
});

watch(
  () => props.items,
  (next) => {
    syncScoreChanges(next);
    void measure();
  },
  { deep: true },
);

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
  position: relative;
  width: 100%;
  pointer-events: none;
}

.veto-ticker--preview {
  pointer-events: auto;
}

/* ——— main bar: two clipped parts (title + names) ——— */
.veto-ticker__bar {
  --vt-glow: color-mix(in srgb, var(--vt-accent, #e10600) 70%, transparent);
  /* same px slant so title-left and names-right stay parallel */
  --vt-slant: 28px;
  --vt-clip-title: polygon(var(--vt-slant) 0, 100% 0, 100% 100%, 0 100%);
  /* left slant + right slant matching title’s left edge */
  --vt-clip-names: polygon(
    var(--vt-slant) 0,
    100% 0,
    calc(100% - var(--vt-slant)) 100%,
    0 100%
  );
  --vt-border: 2px;
  position: relative;
  display: flex;
  align-items: stretch;
  height: var(--vt-h, 64px);
  margin-inline: 0.75rem;
  color: var(--vt-name, #ffffff);
  /* CSS gap cannot be negative — overlap via child margin instead */
  gap: 0;
  background: transparent;
  overflow: visible;
}

/* ——— title block ———
   Red triangle after the slant was from the outer shell fill
   (padding + accent background). Outline now follows the clip only. */
.veto-ticker__title {
  position: relative;
  z-index: 3;
  flex: 0 0 auto;
  align-self: stretch;
  min-width: 10rem;
  padding: 0;
  background: transparent;
  color: var(--vt-title-color, #ffffff);
  /* red stroke along clipped edge — no solid red fill behind the slant */
  filter:
    drop-shadow(0 0 0.6px var(--vt-accent, #e10600))
    drop-shadow(0 1px 0 var(--vt-accent, #e10600))
    drop-shadow(0 -1px 0 var(--vt-accent, #e10600))
    drop-shadow(1px 0 0 var(--vt-accent, #e10600))
    drop-shadow(-1px 0 0 var(--vt-accent, #e10600));
}

.veto-ticker__title-inner {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  min-width: 100%;
  box-sizing: border-box;
  padding: 0 1.5rem 0 2.25rem;
  background: linear-gradient(
    155deg,
    color-mix(in srgb, var(--vt-accent, #e10600) 55%, #1a0000) 0%,
    #0a0a0a 45%,
    color-mix(in srgb, var(--vt-accent, #e10600) 40%, #000) 100%
  );
  clip-path: var(--vt-clip-title);
}

.veto-ticker__title-text {
  position: relative;
  z-index: 1;
  font-size: var(--vt-title-font, 20px);
  font-weight: 800;
  white-space: nowrap;
  text-shadow: 0 0 10px
    color-mix(in srgb, var(--vt-accent, #e10600) 50%, transparent);
}

/* ——— names: tuck under title slant + a bit wider ——— */
.veto-ticker__names {
  position: relative;
  z-index: 2;
  flex: 1 1 auto;
  min-width: 0;
  align-self: stretch;
  /* overlap title slant + widen names into that join */
  margin-inline-start: calc(var(--vt-slant) * -1.35);
  width: calc(100% + (var(--vt-slant) * 0.55));
  padding: 0;
  background: transparent;
  /* top/bottom/left stroke only — right edge nests under title */
  filter:
    drop-shadow(0 1px 0 var(--vt-accent, #e10600))
    drop-shadow(0 -1px 0 var(--vt-accent, #e10600))
    drop-shadow(-1px 0 0 var(--vt-accent, #e10600));
}

.veto-ticker__track-wrap {
  position: relative;
  z-index: 2;
  overflow: hidden;
  display: flex;
  align-items: center;
  height: 100%;
  min-width: 0;
  margin-block: 0;
  background: #000;
  clip-path: var(--vt-clip-names);
}

/* Elongated red blur sweeps along the bar (not per-card) */
.veto-ticker__bar-glow {
  position: absolute;
  z-index: 0;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
}

.veto-ticker__bar-glow-blob {
  position: absolute;
  top: 50%;
  left: 0;
  width: 9rem;
  height: 160%;
  translate: -50% -50%;
  border-radius: 40%;
  background: radial-gradient(
    ellipse at center,
    color-mix(in srgb, var(--vt-accent, #e10600) 70%, #fff) 0%,
    var(--vt-accent, #e10600) 28%,
    color-mix(in srgb, var(--vt-accent, #e10600) 35%, transparent) 62%,
    transparent 100%
  );
  filter: blur(16px);
  opacity: 0.7;
  animation: veto-bar-glow-sweep 5.5s linear infinite;
  will-change: left;
}

.veto-ticker__track-wrap--static {
  justify-content: center;
}

.veto-ticker__track {
  position: relative;
  z-index: 1;
  display: flex;
  width: max-content;
}

.veto-ticker__track--scroll {
  animation-name: veto-marquee;
  animation-timing-function: linear;
  animation-iteration-count: infinite;
}

.veto-ticker__group {
  display: flex;
  align-items: center;
  gap: max(var(--vt-gap, 28px), 1.75rem);
  padding-inline: 1.25rem;
  white-space: nowrap;
}

/* ——— item card: visibility via shadow only ——— */
.veto-ticker__item {
  --item-slant: 10px;
  position: relative;
  z-index: 2;
  display: inline-flex;
  align-items: stretch;
  overflow: visible;
  margin-block: 6px;
  padding: 0;
  font-size: var(--vt-font, 20px);
  font-weight: 700;
}

.veto-ticker__item-body {
  position: relative;
  z-index: 1;
  display: inline-flex;
  flex-direction: row;
  align-items: center;
  gap: 0.65rem;
  padding: 0.32rem 0.7rem 0.32rem 0.9rem;
  background: rgb(0 0 0 / 45%);
  backdrop-filter: blur(2px);
  clip-path: polygon(
    var(--item-slant) 0,
    100% 0,
    calc(100% - var(--item-slant)) 100%,
    0 100%
  );
  filter:
    drop-shadow(0 1px 0 rgb(255 255 255 / 18%))
    drop-shadow(0 3px 8px rgb(0 0 0 / 85%))
    drop-shadow(0 0 12px rgb(0 0 0 / 55%));
}

.veto-ticker__name {
  color: #ffffff;
}

.veto-ticker__score {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 1.7em;
  height: 1.55em;
  padding: 0.12em 0.35em;
  border-radius: 4px;
  border: 2px solid var(--vt-accent, #e10600);
  background: linear-gradient(180deg, #222 0%, #050505 100%);
  color: #ffffff;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
  line-height: 1;
  box-sizing: border-box;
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
  border-radius: 999px;
  background: rgb(0 0 0 / 82%);
  border: 1px solid var(--vt-accent, #e10600);
  box-shadow: 0 0 14px var(--vt-glow);
  animation: veto-score-pop 2.3s ease-out forwards;
  white-space: nowrap;
}

.veto-ticker__pop-name {
  color: #fff;
  font-size: calc(var(--vt-font, 20px) * 0.85);
  font-weight: 700;
}

.veto-ticker__pop-delta {
  font-size: calc(var(--vt-font, 20px) * 1.05);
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
  padding-inline: 1.25rem;
  font-size: calc(var(--vt-font, 20px) * 0.85);
  opacity: 0.75;
  color: #ffffff;
}

@keyframes veto-bar-glow-sweep {
  from {
    left: -8%;
  }
  to {
    left: 108%;
  }
}

@keyframes veto-marquee {
  from {
    transform: translate3d(0, 0, 0);
  }
  to {
    transform: translate3d(var(--veto-shift, 0px), 0, 0);
  }
}

@keyframes veto-score-pulse {
  0% {
    transform: scale(1);
  }
  30% {
    transform: scale(1.4);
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

  .veto-ticker__bar-glow-blob {
    animation: none;
    left: 50%;
    opacity: 0.35;
  }

  .veto-ticker__item--pulse .veto-ticker__score,
  .veto-ticker__pop {
    animation: none;
  }
}
</style>
