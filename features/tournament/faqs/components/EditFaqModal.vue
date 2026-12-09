<template>
  <AppFormModal
    title="تعديل سؤال شائع"
    description="عدّل السؤال أو الإجابة أو ترتيب الظهور"
    :loading="updateREQ.status.value === 'pending'"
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
          v-if="updateREQ.error.value"
          color="error"
          variant="soft"
          icon="i-heroicons-exclamation-triangle"
          :description="mutationErrorDescription(updateREQ.error.value)"
        />
      </UForm>
    </template>
  </AppFormModal>
</template>

<script lang="ts" setup>
import FaqFormFields from "./FaqFormFields.vue";
import type { TournamentFaq } from "~/features/tournament/models/faq";
import { useTournamentFaqsApi } from "~/features/tournament/faqs/composables/useTournamentFaqsApi";
import { tournamentFaqSchema } from "~/features/tournament/faqs/utils/faqSchema";
import { mutationErrorDescription } from "~/features/tournament/shared/mutationError.utils";

const props = defineProps<{
  tourId: string;
  faq: TournamentFaq;
}>();

const emit = defineEmits(["close"]);
const appToast = useAppToast();
const formRef = ref<{ submit: () => void }>();
const state = reactive({
  question: props.faq.question,
  answer: props.faq.answer,
  appearOrder: props.faq.appearOrder,
});

const updateREQ = useTournamentFaqsApi().updateFaq();

const onSubmit = async () => {
  await updateREQ.fetchREQ(props.tourId, props.faq.id, { ...state });
  if (updateREQ.status.value === "success") {
    appToast.success("تم التحديث بنجاح");
    emit("close");
  } else if (updateREQ.status.value === "error") {
    appToast.error("خطأ في التحديث", mutationErrorDescription(updateREQ.error.value));
  }
};
</script>
