<template>
  <UModal
    v-model:open="openProxy"
    title="تصميم شريط OBS"
    description="عدّل المعاينة ثم احفظ لتطبيقها على صفحة OBS"
    :ui="{ content: 'max-w-4xl w-[95vw]' }"
  >
    <template #body>
      <div class="max-h-[70vh] overflow-y-auto pe-1">
        <FatwatObsDesignPanel
          v-model:design="design"
          :preview-items="previewItems"
          :dirty="dirty"
          :saving="saving"
          :error="error"
          embedded
          @dirty="emit('dirty')"
          @save="emit('save')"
          @reset="emit('reset')"
        />
      </div>
    </template>
    <template #footer>
      <div class="flex w-full flex-wrap items-center justify-between gap-2">
        <UButton
          label="افتراضي"
          color="neutral"
          variant="soft"
          :disabled="saving"
          @click="emit('reset')"
        />
        <div class="flex flex-wrap gap-2">
          <UButton
            label="إغلاق"
            color="neutral"
            variant="ghost"
            :disabled="saving"
            @click="requestClose"
          />
          <UButton
            label="حفظ التصميم"
            icon="i-heroicons-check"
            color="primary"
            :loading="saving"
            :disabled="!dirty || saving"
            @click="emit('save')"
          />
        </div>
      </div>
    </template>
  </UModal>
</template>

<script lang="ts" setup>
import type { FatwatObsDesign } from "~/features/fatwat/types/obsDesign";
import type { FatwatEntry } from "~/composables/useFatwatEntries";
import FatwatObsDesignPanel from "./FatwatObsDesignPanel.vue";

const open = defineModel<boolean>("open", { default: false });

const design = defineModel<FatwatObsDesign>("design", { required: true });

const props = defineProps<{
  previewItems: Pick<FatwatEntry, "id" | "name" | "score">[];
  dirty?: boolean;
  saving?: boolean;
  error?: string | null;
}>();

const emit = defineEmits<{
  save: [];
  reset: [];
  dirty: [];
  "request-close": [];
}>();

/** Intercept close attempts so parent can confirm unsaved changes. */
const openProxy = computed({
  get: () => open.value,
  set: (value: boolean) => {
    if (value) {
      open.value = true;
      return;
    }
    if (props.dirty) {
      emit("request-close");
      return;
    }
    open.value = false;
  },
});

function requestClose() {
  if (props.dirty) {
    emit("request-close");
    return;
  }
  open.value = false;
}
</script>
