<template>
  <div class="flex flex-col gap-4" :class="{ 'rounded-xl border border-gray-200 p-4 dark:border-gray-800': !embedded }">
    <div
      v-if="!embedded"
      class="flex flex-wrap items-center justify-between gap-3"
    >
      <div>
        <h2 class="text-lg font-bold text-gray-900 dark:text-gray-100">
          تصميم شريط OBS
        </h2>
        <p class="text-sm text-gray-500">
          عدّل المعاينة ثم احفظ لتطبيقها على صفحة OBS مباشرة
        </p>
      </div>
      <div class="flex flex-wrap gap-2">
        <UButton
          label="افتراضي"
          color="neutral"
          variant="soft"
          size="sm"
          :disabled="saving"
          @click="emit('reset')"
        />
        <UButton
          label="حفظ التصميم"
          icon="i-heroicons-check"
          color="primary"
          size="sm"
          :loading="saving"
          :disabled="!dirty || saving"
          @click="emit('save')"
        />
      </div>
    </div>

    <UAlert v-if="error" color="error" variant="soft" :title="error" />

    <div
      class="overflow-hidden rounded-lg border border-dashed border-gray-300 dark:border-gray-700"
      style="
        background: repeating-conic-gradient(#e5e7eb 0% 25%, #f9fafb 0% 50%)
          0 0 / 16px 16px;
      "
    >
      <div class="bg-black/25 p-3">
        <p class="mb-2 text-xs font-medium text-white/80">معاينة الشريط</p>
        <FatwatObsTicker :design="model" :items="previewItems" preview />
      </div>
    </div>

    <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <UFormField label="عنوان الشريط" class="sm:col-span-2 lg:col-span-3">
        <UInput v-model="model.title" size="md" @update:model-value="touch" />
      </UFormField>

      <UFormField :label="`ارتفاع الشريط (${model.barHeight}px)`">
        <input
          v-model.number="model.barHeight"
          type="range"
          min="36"
          max="120"
          class="fatwat-range w-full"
          @input="touch"
        />
      </UFormField>

      <UFormField :label="`حجم خط الأسماء (${model.fontSize}px)`">
        <input
          v-model.number="model.fontSize"
          type="range"
          min="12"
          max="48"
          class="fatwat-range w-full"
          @input="touch"
        />
      </UFormField>

      <UFormField :label="`حجم خط العنوان (${model.titleFontSize}px)`">
        <input
          v-model.number="model.titleFontSize"
          type="range"
          min="12"
          max="40"
          class="fatwat-range w-full"
          @input="touch"
        />
      </UFormField>

      <UFormField :label="`سرعة التمرير (${model.scrollSpeed}px/ث)`">
        <input
          v-model.number="model.scrollSpeed"
          type="range"
          min="10"
          max="200"
          class="fatwat-range w-full"
          @input="touch"
        />
      </UFormField>

      <UFormField :label="`المسافة بين الأسماء (${model.itemGap}px)`">
        <input
          v-model.number="model.itemGap"
          type="range"
          min="8"
          max="80"
          class="fatwat-range w-full"
          @input="touch"
        />
      </UFormField>

      <UFormField :label="`استدارة النقاط (${model.scoreRadius}px)`">
        <input
          v-model.number="model.scoreRadius"
          type="range"
          min="0"
          max="20"
          class="fatwat-range w-full"
          @input="touch"
        />
      </UFormField>

      <UFormField
        v-for="field in colorFields"
        :key="field.key"
        :label="field.label"
      >
        <div class="flex items-center gap-2">
          <input
            v-model="model[field.key]"
            type="color"
            class="h-9 w-12 cursor-pointer rounded border border-gray-300 bg-transparent dark:border-gray-700"
            @input="touch"
          />
          <UInput
            v-model="model[field.key]"
            size="md"
            class="flex-1"
            @update:model-value="touch"
          />
        </div>
      </UFormField>

      <UFormField
        label="فرض التمرير في المعاينة"
        class="sm:col-span-2 lg:col-span-3"
      >
        <UCheckbox
          v-model="model.forceScroll"
          label="تمرير مستمر حتى مع أسماء قليلة (للاختبار)"
          @update:model-value="touch"
        />
      </UFormField>
    </div>

    <p v-if="dirty" class="text-xs text-amber-600 dark:text-amber-400">
      لديك تغييرات غير محفوظة — اضغط «حفظ التصميم» لتطبيقها على OBS.
    </p>
  </div>
</template>

<script lang="ts" setup>
import type { FatwatObsDesign } from "~/features/fatwat/types/obsDesign";
import type { FatwatEntry } from "~/composables/useFatwatEntries";
import FatwatObsTicker from "./FatwatObsTicker.vue";

const model = defineModel<FatwatObsDesign>("design", { required: true });

withDefaults(
  defineProps<{
    previewItems: Pick<FatwatEntry, "id" | "name" | "score">[];
    dirty?: boolean;
    saving?: boolean;
    error?: string | null;
    embedded?: boolean;
  }>(),
  { embedded: false },
);

const emit = defineEmits<{
  save: [];
  reset: [];
  dirty: [];
}>();

const colorFields = [
  { key: "barBgStart" as const, label: "لون خلفية الشريط (بداية)" },
  { key: "barBgEnd" as const, label: "لون خلفية الشريط (نهاية)" },
  { key: "titleBg" as const, label: "خلفية العنوان" },
  { key: "titleColor" as const, label: "لون نص العنوان" },
  { key: "nameColor" as const, label: "لون الأسماء" },
  { key: "scoreBg" as const, label: "خلفية النقاط" },
  { key: "scoreColor" as const, label: "لون رقم النقاط" },
];

function touch() {
  emit("dirty");
}
</script>

<style scoped>
.fatwat-range {
  accent-color: #f59e0b;
  height: 1.5rem;
}
</style>
