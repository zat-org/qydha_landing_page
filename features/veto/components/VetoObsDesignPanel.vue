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

    <div class="overflow-hidden rounded-lg border border-zinc-800 bg-black">
      <div class="p-4">
        <div class="mb-3 flex items-center justify-between gap-2">
          <p class="text-xs font-medium text-white/70">معاينة الشريط</p>
          <UButton
            label="تجربة الصعود"
            size="xs"
            color="neutral"
            variant="soft"
            @click="tickerRef?.demoRise()"
          />
        </div>
        <div class="relative pt-40">
          <VetoObsTicker
            ref="tickerRef"
            :design="model"
            :items="previewItems"
            preview
          />
        </div>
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
          min="48"
          max="140"
          class="veto-range w-full"
          @input="touch"
        />
      </UFormField>

      <UFormField :label="`حجم خط الأسماء (${model.fontSize}px)`">
        <input
          v-model.number="model.fontSize"
          type="range"
          min="12"
          max="48"
          class="veto-range w-full"
          @input="touch"
        />
      </UFormField>

      <UFormField :label="`حجم خط العنوان (${model.titleFontSize}px)`">
        <input
          v-model.number="model.titleFontSize"
          type="range"
          min="12"
          max="40"
          class="veto-range w-full"
          @input="touch"
        />
      </UFormField>

      <UFormField :label="`سرعة التمرير (${model.scrollSpeed}px/ث)`">
        <input
          v-model.number="model.scrollSpeed"
          type="range"
          min="10"
          max="200"
          class="veto-range w-full"
          @input="touch"
        />
      </UFormField>

      <UFormField :label="`المسافة بين الأسماء (${model.itemGap}px)`">
        <input
          v-model.number="model.itemGap"
          type="range"
          min="0"
          max="80"
          class="veto-range w-full"
          @input="touch"
        />
      </UFormField>

      <UFormField :label="`استدارة الرقم (${model.scoreRadius}px)`">
        <input
          v-model.number="model.scoreRadius"
          type="range"
          min="0"
          max="999"
          class="veto-range w-full"
          @input="touch"
        />
      </UFormField>

      <UFormField :label="`توزيع الأسماء على العرض (${model.riseSpread}%)`">
        <input
          v-model.number="model.riseSpread"
          type="range"
          min="0"
          max="80"
          class="veto-range w-full"
          @input="touch"
        />
      </UFormField>

      <UFormField :label="`تأخير بين الأسماء (${model.riseDelay}ms)`">
        <input
          v-model.number="model.riseDelay"
          type="range"
          min="0"
          max="800"
          step="20"
          class="veto-range w-full"
          @input="touch"
        />
      </UFormField>

      <UFormField :label="`مدة الصعود (${(model.riseDuration / 1000).toFixed(1)}ث)`">
        <input
          v-model.number="model.riseDuration"
          type="range"
          min="1200"
          max="6000"
          step="100"
          class="veto-range w-full"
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

      <UFormField
        label="حد النقاط على شريط OBS"
        class="sm:col-span-2"
        hint="بدون حد تظهر كل القيم بما فيها السالبة والصفر"
      >
        <div class="flex flex-col gap-2">
          <UCheckbox
            v-model="model.scoreLimitEnabled"
            label="تفعيل حد أدنى للنقاط على الشريط"
            @update:model-value="touch"
          />
          <UInput
            v-model.number="model.scoreLimit"
            type="number"
            step="1"
            size="md"
            :disabled="!model.scoreLimitEnabled"
            placeholder="مثال: 1 أو 0 أو −1"
            @update:model-value="touch"
          />
          <p class="text-xs text-gray-500">
            {{
              model.scoreLimitEnabled
                ? `يظهر من لديه ${model.scoreLimit} نقطة فأكثر`
                : "لا يوجد حد — كل الأسماء الظاهرة تُعرض بأي نقاط"
            }}
          </p>
        </div>
      </UFormField>

      <UFormField label="وضع الصوت في OBS" class="sm:col-span-2">
        <div class="flex flex-wrap gap-2">
          <UButton
            label="صوت لكل تغيير"
            size="sm"
            :color="model.soundMode === 'each' ? 'primary' : 'neutral'"
            :variant="model.soundMode === 'each' ? 'solid' : 'soft'"
            @click="setSoundMode('each')"
          />
          <UButton
            label="صوت واحد لكل عملية"
            size="sm"
            :color="model.soundMode === 'batch' ? 'primary' : 'neutral'"
            :variant="model.soundMode === 'batch' ? 'solid' : 'soft'"
            @click="setSoundMode('batch')"
          />
        </div>
      </UFormField>
    </div>

    <p v-if="dirty" class="text-xs text-amber-600 dark:text-amber-400">
      لديك تغييرات غير محفوظة — اضغط «حفظ التصميم» لتطبيقها على OBS.
    </p>
  </div>
</template>

<script lang="ts" setup>
import type { VetoObsDesign } from "~/features/veto/types/obsDesign";
import type { VetoEntry } from "~/composables/useVetoEntries";
import VetoObsTicker from "./VetoObsTicker.vue";

const model = defineModel<VetoObsDesign>("design", { required: true });

withDefaults(
  defineProps<{
    previewItems: Pick<VetoEntry, "id" | "name" | "score">[];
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

const tickerRef = ref<InstanceType<typeof VetoObsTicker> | null>(null);

const colorFields = [
  { key: "accentColor" as const, label: "لون التوهج الأحمر" },
  { key: "barBgStart" as const, label: "لون خلفية الشريط (بداية)" },
  { key: "barBgEnd" as const, label: "لون خلفية الشريط (نهاية)" },
  { key: "titleBg" as const, label: "خلفية العنوان" },
  { key: "titleColor" as const, label: "لون نص العنوان" },
  { key: "nameColor" as const, label: "لون الأسماء" },
  { key: "scoreBg" as const, label: "خلفية دائرة النقاط" },
  { key: "scoreColor" as const, label: "لون رقم النقاط" },
];

function touch() {
  emit("dirty");
}

function setSoundMode(mode: "each" | "batch") {
  model.value.soundMode = mode;
  touch();
}
</script>

<style scoped>
.veto-range {
  accent-color: #e10600;
  height: 1.5rem;
}
</style>
