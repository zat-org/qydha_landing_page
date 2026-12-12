<template>
  <div
    class="fatwat-ticker"
    :class="{ 'fatwat-ticker--preview': preview }"
    :style="rootStyle"
  >
    <div class="fatwat-ticker__bar" dir="rtl">
      <div class="fatwat-ticker__title">{{ design.title }}</div>
      <div
        ref="wrapRef"
        class="fatwat-ticker__track-wrap"
        :class="{ 'fatwat-ticker__track-wrap--static': !shouldScroll }"
      >
        <div
          v-if="items.length"
          class="fatwat-ticker__track"
          :class="{ 'fatwat-ticker__track--scroll': shouldScroll }"
          :style="trackStyle"
        >
          <div
            v-for="loop in copies"
            :key="loop"
            :ref="loop === 1 ? setGroupRef : undefined"
            class="fatwat-ticker__group"
            :aria-hidden="loop > 1"
          >
            <span
              v-for="item in items"
              :key="`${loop}-${item.id}`"
              class="fatwat-ticker__item"
            >
              <span class="fatwat-ticker__name">{{ item.name }}</span>
              <span class="fatwat-ticker__score">{{ item.score }}</span>
            </span>
          </div>
        </div>
        <div v-else class="fatwat-ticker__empty">لا أسماء بنقاط حالياً</div>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
import type { FatwatObsDesign } from "~/features/fatwat/types/obsDesign";
import type { FatwatEntry } from "~/composables/useFatwatEntries";

const props = withDefaults(
  defineProps<{
    design: FatwatObsDesign;
    items: Pick<FatwatEntry, "id" | "name" | "score">[];
    preview?: boolean;
  }>(),
  { preview: false },
);

const wrapRef = ref<HTMLElement | null>(null);
const groupEl = ref<HTMLElement | null>(null);
const shouldScroll = ref(false);
const copies = ref(1);
const durationSec = ref(20);
const shiftPx = ref(0);

function setGroupRef(el: Element | ComponentPublicInstance | null) {
  groupEl.value = el instanceof HTMLElement ? el : null;
}

const rootStyle = computed(() => {
  const d = props.design;
  return {
    "--ft-h": `${d.barHeight}px`,
    "--ft-font": `${d.fontSize}px`,
    "--ft-title-font": `${d.titleFontSize}px`,
    "--ft-gap": `${d.itemGap}px`,
    "--ft-bar-start": d.barBgStart,
    "--ft-bar-end": d.barBgEnd,
    "--ft-title-bg": d.titleBg,
    "--ft-title-color": d.titleColor,
    "--ft-name": d.nameColor,
    "--ft-score-bg": d.scoreBg,
    "--ft-score-color": d.scoreColor,
    "--ft-score-radius": `${d.scoreRadius}px`,
  } as Record<string, string>;
});

const trackStyle = computed(() => {
  if (!shouldScroll.value) return undefined;
  return {
    animationDuration: `${durationSec.value}s`,
    "--fatwat-shift": `${shiftPx.value}px`,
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

  if (!props.design.forceScroll && groupW <= wrapW + 4) {
    shouldScroll.value = false;
    copies.value = 1;
    shiftPx.value = 0;
    return;
  }

  const needed = Math.max(2, Math.ceil((wrapW * 2) / Math.max(groupW, 1)) + 1);
  copies.value = needed;
  shiftPx.value = groupW;
  durationSec.value = Math.max(8, groupW / speed);
  shouldScroll.value = true;
  await nextTick();
}

let resizeObserver: ResizeObserver | null = null;

onMounted(() => {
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
  () => [props.items, props.design] as const,
  () => {
    void measure();
  },
  { deep: true },
);
</script>

<style scoped>
.fatwat-ticker {
  width: 100%;
  pointer-events: none;
}

.fatwat-ticker--preview {
  pointer-events: auto;
}

.fatwat-ticker__bar {
  display: flex;
  align-items: stretch;
  height: var(--ft-h, 56px);
  background: linear-gradient(
    90deg,
    var(--ft-bar-start, #0f172a) 0%,
    var(--ft-bar-end, #1e293b) 55%,
    var(--ft-bar-start, #0f172a) 100%
  );
  color: var(--ft-name, #f8fafc);
  box-shadow: 0 -4px 24px rgb(0 0 0 / 35%);
  overflow: hidden;
}

.fatwat-ticker__title {
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  padding: 0 1.1rem;
  font-size: var(--ft-title-font, 18px);
  font-weight: 800;
  letter-spacing: 0.02em;
  background: var(--ft-title-bg, #b45309);
  color: var(--ft-title-color, #fff7ed);
  white-space: nowrap;
  z-index: 2;
}

.fatwat-ticker__track-wrap {
  flex: 1 1 auto;
  overflow: hidden;
  display: flex;
  align-items: center;
  position: relative;
  min-width: 0;
}

.fatwat-ticker__track-wrap--static {
  justify-content: center;
}

.fatwat-ticker__track {
  display: flex;
  width: max-content;
}

.fatwat-ticker__track--scroll {
  animation-name: fatwat-marquee;
  animation-timing-function: linear;
  animation-iteration-count: infinite;
}

.fatwat-ticker__group {
  display: flex;
  align-items: center;
  gap: var(--ft-gap, 40px);
  padding-inline: 1.5rem;
  white-space: nowrap;
}

.fatwat-ticker__item {
  display: inline-flex;
  align-items: baseline;
  gap: 0.55rem;
  font-size: var(--ft-font, 19px);
  font-weight: 600;
}

.fatwat-ticker__name {
  color: var(--ft-name, #f8fafc);
}

.fatwat-ticker__score {
  display: inline-flex;
  min-width: 1.6rem;
  justify-content: center;
  padding: 0.05rem 0.4rem;
  border-radius: var(--ft-score-radius, 6px);
  background: var(--ft-score-bg, #f59e0b);
  color: var(--ft-score-color, #1c1917);
  font-weight: 800;
  font-variant-numeric: tabular-nums;
}

.fatwat-ticker__empty {
  padding-inline: 1.25rem;
  font-size: calc(var(--ft-font, 19px) * 0.85);
  opacity: 0.75;
  color: var(--ft-name, #f8fafc);
}

@keyframes fatwat-marquee {
  from {
    transform: translate3d(0, 0, 0);
  }
  to {
    transform: translate3d(var(--fatwat-shift, 0px), 0, 0);
  }
}
</style>
