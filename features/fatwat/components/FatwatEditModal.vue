<template>
  <AppFormModal
    v-model:open="open"
    title="تعديل الاسم"
    description="عدّل الاسم أو النقاط ثم احفظ"
    submit-label="حفظ"
    submit-icon="i-heroicons-check"
    :loading="loading"
    :disabled="!name.trim()"
    @submit="onSubmit"
    @close="reset"
  >
    <template #body>
      <div class="flex flex-col gap-4">
        <UFormField label="الاسم" required>
          <UInput
            v-model="name"
            size="lg"
            autocomplete="off"
            :disabled="loading"
          />
        </UFormField>
        <UFormField label="النقاط" required>
          <UInput
            v-model.number="score"
            type="number"
            min="0"
            step="1"
            size="lg"
            :disabled="loading"
            @keydown.enter.prevent="onSubmit"
          />
        </UFormField>
      </div>
    </template>
  </AppFormModal>
</template>

<script lang="ts" setup>
import type { FatwatEntry } from "~/composables/useFatwatEntries";

const open = defineModel<boolean>("open", { default: false });

const props = defineProps<{
  entry: FatwatEntry | null;
}>();

const emit = defineEmits<{
  submit: [id: string, patch: { name: string; score: number }];
}>();

const name = ref("");
const score = ref(0);
const loading = ref(false);

function reset() {
  loading.value = false;
}

watch(
  () => [open.value, props.entry] as const,
  ([isOpen, entry]) => {
    if (!isOpen || !entry) return;
    name.value = entry.name;
    score.value = entry.score;
    loading.value = false;
  },
);

function onSubmit() {
  const entry = props.entry;
  const trimmed = name.value.trim();
  if (!entry || !trimmed || loading.value) return;
  loading.value = true;
  emit("submit", entry.id, {
    name: trimmed,
    score: Math.max(0, Math.floor(Number(score.value) || 0)),
  });
}

function finish(success: boolean) {
  loading.value = false;
  if (success) open.value = false;
}

defineExpose({ finish });
</script>
