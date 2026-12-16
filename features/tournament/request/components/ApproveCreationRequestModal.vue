<template>
  <AppFormModal
    v-model:open="open"
    title="الموافقة على طلب البطولة"
    :description="
      addPlayersByQydha
        ? 'حدّد الحد الأدنى لأيام الاشتراك قبل الموافقة'
        : 'تأكيد الموافقة على طلب إنشاء البطولة'
    "
    submit-label="موافقة"
    submit-icon="i-heroicons-check"
    submit-color="success"
    :loading="loading"
    :disabled="loading || isSubmitDisabled"
    @submit="handleSubmit"
    @close="emit('close')"
  >
    <template #body>
      <div class="space-y-4">
        <template v-if="addPlayersByQydha">
          <div class="flex flex-wrap gap-2">
            <UBadge
              v-for="preset in presets"
              :key="preset.label"
              size="lg"
              class="cursor-pointer select-none"
              :variant="minimumSubscriptionDays === preset.value ? 'solid' : 'subtle'"
              :color="minimumSubscriptionDays === preset.value ? 'primary' : 'neutral'"
              :label="preset.label"
              @click="applyPreset(preset.value)"
            />
          </div>

          <UFormField
            label="الحد الأدنى لأيام الاشتراك"
            name="minimumSubscriptionDays"
            :error="error"
          >
            <UInput
              :model-value="inputDisplay"
              type="number"
              min="0"
              step="1"
              inputmode="numeric"
              placeholder="مثال: 0"
              @update:model-value="onInput"
            />
          </UFormField>
        </template>
        <p
          v-else
          class="text-center text-base leading-relaxed text-gray-700 dark:text-gray-200"
        >
          هل أنت متأكد من الموافقة على هذا الطلب؟
        </p>
      </div>
    </template>
  </AppFormModal>
</template>

<script setup lang="ts">
import type { ApproveTournamentCreationRequestDto } from "~/features/tournament/models/tournamentRequest";

const open = defineModel<boolean>("open", { default: false });

const props = defineProps<{
  addPlayersByQydha: boolean;
  loading?: boolean;
}>();

const emit = defineEmits<{
  confirm: [body: ApproveTournamentCreationRequestDto];
  close: [];
}>();

const presets = [
  { label: "مجاني", value: 0 },
  { label: "يوم", value: 1 },
  { label: "أسبوع", value: 7 },
  { label: "شهر", value: 30 },
] as const;

const minimumSubscriptionDays = ref<number | null>(null);
const error = ref<string | undefined>();

const inputDisplay = computed(() =>
  minimumSubscriptionDays.value == null ? "" : String(minimumSubscriptionDays.value),
);

const isSubmitDisabled = computed(() => {
  if (!props.addPlayersByQydha) return false;
  const value = minimumSubscriptionDays.value;
  return value == null || !Number.isInteger(value) || value < 0;
});

watch(open, (isOpen) => {
  if (isOpen) {
    minimumSubscriptionDays.value = null;
    error.value = undefined;
  }
});

function applyPreset(value: number) {
  minimumSubscriptionDays.value = value;
  error.value = undefined;
}

function onInput(raw: string | number | null | undefined) {
  const text = String(raw ?? "").trim();
  if (text === "") {
    minimumSubscriptionDays.value = null;
    error.value = undefined;
    return;
  }

  const parsed = Number.parseInt(text, 10);
  if (!Number.isFinite(parsed)) {
    minimumSubscriptionDays.value = null;
    return;
  }

  minimumSubscriptionDays.value = parsed;
  if (parsed < 0) {
    error.value = "يجب أن تكون القيمة 0 أو أكثر";
  } else {
    error.value = undefined;
  }
}

function handleSubmit() {
  if (props.loading || isSubmitDisabled.value) return;

  if (!props.addPlayersByQydha) {
    emit("confirm", {});
    return;
  }

  const value = minimumSubscriptionDays.value;
  if (value == null || !Number.isInteger(value) || value < 0) {
    error.value = "أدخل عدداً صحيحاً أكبر من أو يساوي 0";
    return;
  }

  error.value = undefined;
  emit("confirm", { minimumSubscriptionDays: value });
}
</script>
