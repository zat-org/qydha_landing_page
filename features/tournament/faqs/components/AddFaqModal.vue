<template>
  <AppFormModal
    title="إضافة سؤال شائع"
    description="أضف سؤالاً وإجابته ليظهر في صفحة البطولة"
    :submit-label="APP_LABELS.add"
    :submit-icon="APP_ICONS.add"
    :loading="createREQ.status.value === 'pending'"
    @submit="formRef?.submit()"
    @close="emit('close')"
  >
    <template #body>
      <UForm
        ref="formRef"
        :state="state"
        :schema="tournamentFaqSchema"
        class="space-y-4"
        @submit="onSubmit"
      >
        <FaqFormFields v-model="state" />
        <UAlert
          v-if="createREQ.error.value"
          color="error"
          variant="soft"
          icon="i-heroicons-exclamation-triangle"
          :description="mutationErrorDescription(createREQ.error.value)"
        />
      </UForm>
    </template>
  </AppFormModal>
</template>

<script lang="ts" setup>
import FaqFormFields from "./FaqFormFields.vue";
import { createEmptyTournamentFaqInput } from "~/features/tournament/models/faq";
import { useTournamentFaqsApi } from "~/features/tournament/faqs/composables/useTournamentFaqsApi";
import { tournamentFaqSchema } from "~/features/tournament/faqs/utils/faqSchema";
import { mutationErrorDescription } from "~/features/tournament/shared/mutationError.utils";

const props = defineProps<{
  tourId: string;
  defaultAppearOrder?: number;
  initialQuestion?: string;
  initialAnswer?: string;
}>();

const emit = defineEmits(["close"]);
const appToast = useAppToast();
const formRef = ref<{ submit: () => void }>();
const state = reactive(
  createEmptyTournamentFaqInput(props.defaultAppearOrder ?? 0, {
    question: props.initialQuestion,
    answer: props.initialAnswer,
  }),
);

const createREQ = useTournamentFaqsApi().createFaq();

const onSubmit = async () => {
  await createREQ.fetchREQ(props.tourId, { ...state });
  if (createREQ.status.value === "success") {
    appToast.success("تمت الإضافة بنجاح");
    emit("close");
  } else if (createREQ.status.value === "error") {
    appToast.error("خطأ في الإضافة", mutationErrorDescription(createREQ.error.value));
  }
};
</script>
