<template>
  <ClientOnly>
    <div ref="rootRef" class="relative w-full">
      <UInput
        :model-value="displayValue"
        readonly
        :disabled="disabled"
        :placeholder="placeholder"
        icon="i-heroicons-calendar-days"
        class="cursor-pointer"
        @click="openPicker"
        @keydown.enter.prevent="openPicker"
        @keydown.space.prevent="openPicker"
      />

      <Teleport to="body">
        <div
          v-if="isOpen"
          class="async-date-picker-layer"
          @mousedown.stop
          @pointerdown.stop
          @click.stop
        >
          <div
            class="async-date-picker-backdrop"
            aria-hidden="true"
            @pointerdown.prevent="closePicker"
          />
          <div
            ref="panelRef"
            class="async-date-picker-panel"
            role="dialog"
            aria-modal="true"
            :style="panelStyle"
            tabindex="-1"
            @mousedown.stop
            @pointerdown.stop
          >
            <VDatePicker
              v-model="internalRange"
              v-bind="$attrs"
              is-range
              dir="ltr"
              :is-dark="isDark"
              mode="date"
              :popover="false"
              :columns="columns"
            />
          </div>
        </div>
      </Teleport>
    </div>
  </ClientOnly>
</template>

<script setup lang="ts">
import { defineAsyncComponent } from "vue";

defineOptions({ inheritAttrs: false });

export type DateRangeModel = {
  start: Date;
  end: Date;
} | null;

const VDatePicker = defineAsyncComponent(() =>
  import("v-calendar").then((m) => {
    import("v-calendar/style.css");
    return m.DatePicker;
  }),
);

const colorMode = useColorMode();

const props = withDefaults(
  defineProps<{
    disabled?: boolean;
    placement?: "top" | "bottom";
    placeholder?: string;
    columns?: number;
  }>(),
  {
    disabled: false,
    placement: "bottom",
    placeholder: "اختر الفترة",
    columns: 2,
  },
);

const isDark = computed(() => colorMode.value === "dark");

const model = defineModel<DateRangeModel>({ default: null });

const rootRef = ref<HTMLElement | null>(null);
const panelRef = ref<HTMLElement | null>(null);
const isOpen = ref(false);
const panelStyle = ref<Record<string, string>>({});

function formatDay(date: Date) {
  const dd = String(date.getDate()).padStart(2, "0");
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const yyyy = date.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

const displayValue = computed(() => {
  const range = model.value;
  if (!range?.start || !range?.end) return "";
  if (Number.isNaN(range.start.getTime()) || Number.isNaN(range.end.getTime())) {
    return "";
  }
  return `${formatDay(range.start)} — ${formatDay(range.end)}`;
});

const internalRange = computed<DateRangeModel>({
  get: () => model.value,
  set: (value) => {
    if (
      value &&
      value.start instanceof Date &&
      value.end instanceof Date &&
      !Number.isNaN(value.start.getTime()) &&
      !Number.isNaN(value.end.getTime())
    ) {
      model.value = { start: value.start, end: value.end };
      if (isOpen.value) closePicker();
      return;
    }
    model.value = null;
  },
});

function updatePanelPosition() {
  const anchor = rootRef.value;
  if (!anchor) return;

  const rect = anchor.getBoundingClientRect();
  const panelWidth = panelRef.value?.offsetWidth ?? 560;
  const panelHeight = panelRef.value?.offsetHeight ?? 360;
  const gap = 4;

  const left = Math.min(
    Math.max(8, rect.left),
    Math.max(8, window.innerWidth - panelWidth - 8),
  );

  const top =
    props.placement === "bottom"
      ? rect.bottom + gap
      : Math.max(8, rect.top - panelHeight - gap);

  panelStyle.value = {
    top: `${top}px`,
    left: `${left}px`,
  };
}

async function openPicker() {
  if (props.disabled) return;
  isOpen.value = true;
  await nextTick();
  updatePanelPosition();
  requestAnimationFrame(() => {
    updatePanelPosition();
    panelRef.value?.focus({ preventScroll: true });
    requestAnimationFrame(() => updatePanelPosition());
  });
}

function closePicker() {
  isOpen.value = false;
}

function onWindowChange() {
  if (isOpen.value) updatePanelPosition();
}

watch(isOpen, (open) => {
  if (!import.meta.client) return;
  if (open) {
    window.addEventListener("resize", onWindowChange);
    window.addEventListener("scroll", onWindowChange, true);
  } else {
    window.removeEventListener("resize", onWindowChange);
    window.removeEventListener("scroll", onWindowChange, true);
  }
});

onBeforeUnmount(() => {
  if (!import.meta.client) return;
  window.removeEventListener("resize", onWindowChange);
  window.removeEventListener("scroll", onWindowChange, true);
});
</script>

<style>
.async-date-picker-layer {
  position: fixed;
  inset: 0;
  z-index: 100000;
  pointer-events: auto;
}

.async-date-picker-backdrop {
  position: absolute;
  inset: 0;
  background: transparent;
  pointer-events: auto;
}

.async-date-picker-panel {
  position: fixed;
  z-index: 100001;
  pointer-events: auto;
  border-radius: 0.75rem;
  border: 1px solid rgb(229 231 235);
  background: white;
  box-shadow:
    0 10px 15px -3px rgb(0 0 0 / 0.1),
    0 4px 6px -4px rgb(0 0 0 / 0.1);
  overflow: hidden;
}

.async-date-picker-panel:focus {
  outline: none;
}

.dark .async-date-picker-panel {
  border-color: rgb(55 65 81);
  background: rgb(17 24 39);
}
</style>
