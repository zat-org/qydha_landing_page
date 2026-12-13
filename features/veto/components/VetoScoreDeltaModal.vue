<template>
  <AppFormModal
    v-model:open="open"
    :title="isIncrease ? 'زيادة النقاط' : 'إنقاص النقاط'"
    :description="description"
    :submit-label="isIncrease ? 'إضافة' : 'إنقاص'"
    :submit-icon="isIncrease ? 'i-heroicons-plus' : 'i-heroicons-minus'"
    :loading="loading"
    :disabled="!amountValid"
    @submit="onSubmit"
    @close="reset"
  >
    <template #body>
      <div class="flex flex-col gap-4">
        <p class="text-sm text-gray-600 dark:text-gray-300">
          الاسم:
          <span class="font-bold text-gray-900 dark:text-gray-100">{{
            entry?.name
          }}</span>
          — الحالي:
          <span class="font-bold tabular-nums">{{ entry?.score ?? 0 }}</span>
        </p>
        <UFormField :label="isIncrease ? 'كم نقطة تريد إضافتها؟' : 'كم نقطة تريد إنقاصها؟'" required>
          <UInput
            ref="inputRef"
            v-model.number="amount"
            type="number"
            min="1"
            :max="isIncrease ? undefined : entry?.score"
            step="1"
            size="lg"
            inputmode="numeric"
            :disabled="loading"
            @keydown.enter.prevent="onSubmit"
          />
        </UFormField>
      </div>
    </template>
  </AppFormModal>
</template>

<script lang="ts" setup>
import type { VetoEntry } from "~/composables/useVetoEntries";

const open = defineModel<boolean>("open", { default: false });

const props = defineProps<{
  entry: VetoEntry | null;
  /** +1 increase, -1 decrease */
  direction: 1 | -1;
}>();

const emit = defineEmits<{
  submit: [id: string, delta: number];
}>();

const amount = ref(1);
const loading = ref(false);
const inputRef = ref<{ $el?: HTMLElement } | null>(null);

const isIncrease = computed(() => props.direction > 0);

const description = computed(() =>
  isIncrease.value
    ? "أدخل عدد النقاط التي تريد إضافتها"
    : "أدخل عدد النقاط التي تريد إنقاصها",
);

const amountValid = computed(() => {
  const n = Math.floor(Number(amount.value));
  if (!Number.isFinite(n) || n < 1) return false;
  if (!isIncrease.value && props.entry && n > props.entry.score) return false;
  return true;
});

function reset() {
  amount.value = 1;
  loading.value = false;
}

watch(open, async (isOpen) => {
  if (!isOpen) {
    reset();
    return;
  }
  amount.value = 1;
  loading.value = false;
  await nextTick();
  const el = inputRef.value?.$el?.querySelector?.("input") as
    | HTMLInputElement
    | undefined;
  el?.focus();
  el?.select();
});

function onSubmit() {
  const entry = props.entry;
  if (!entry || loading.value || !amountValid.value) return;
  const n = Math.floor(Number(amount.value));
  loading.value = true;
  emit("submit", entry.id, props.direction * n);
}

function finish(success: boolean) {
  loading.value = false;
  if (success) open.value = false;
}

defineExpose({ finish });
</script>
