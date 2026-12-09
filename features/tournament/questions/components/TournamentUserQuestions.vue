<template>
  <AppListCard v-if="!embedded && tour">
    <template #header>
      <AppPageHeader
        title="أسئلة المستخدمين"
        :count="totalCount"
        :back-to="`/tournament/${tour_id}`"
      />
    </template>
    <TournamentUserQuestionsContent
      v-model:page-number="params.pageNumber"
      v-bind="contentProps"
      v-on="contentEvents"
    />
  </AppListCard>

  <TournamentUserQuestionsContent
    v-else-if="embedded && tour"
    v-model:page-number="params.pageNumber"
    v-bind="contentProps"
    v-on="contentEvents"
  />
</template>

<script lang="ts" setup>
import type { TournamentUserQuestion } from "~/features/tournament/models/userQuestion";
import AddFaqModal from "~/features/tournament/faqs/components/AddFaqModal.vue";
import TournamentUserQuestionsContent from "./TournamentUserQuestionsContent.vue";
import { useTournamentFaqsApi } from "~/features/tournament/faqs/composables/useTournamentFaqsApi";
import { TournamentDetailedState } from "~/features/tournament/models/tournament";
import { useSingleTournament } from "~/features/tournament/detail/composables/api/useSingleTournament";
import { useTournamentUserQuestionsApi } from "~/features/tournament/questions/composables/useTournamentUserQuestionsApi";
import { mutationErrorDescription } from "~/features/tournament/shared/mutationError.utils";

withDefaults(
  defineProps<{
    embedded?: boolean;
  }>(),
  { embedded: false },
);

const overlay = useOverlay();
const route = useRoute();
const appToast = useAppToast();
const { can } = usePermissions();
const tour_id = String(route.params.id ?? "");

const tourREQ = await useSingleTournament().getSingelTournament(tour_id);
if (tourREQ.status.value === "error") {
  navigateTo("/tournament");
}

const tour = computed(() => tourREQ.data.value?.tournament);

const canMutate = computed(
  () =>
    can(PERMISSIONS.questions.manage) &&
    tour.value?.detailedState != TournamentDetailedState.Finished,
);

const params = ref({
  pageNumber: 1,
  pageSize: 10,
  searchToken: null as string | null,
});

function onSearch(value: string) {
  params.value.searchToken = value ? value : null;
  params.value.pageNumber = 1;
}

const { getQuestions, answerQuestion, deleteQuestion } =
  useTournamentUserQuestionsApi();

const getQuestionsREQ = getQuestions(tour_id, params);
const getFaqsREQ = useTournamentFaqsApi().getFaqs(tour_id);
const answerREQ = answerQuestion();
const deleteREQ = deleteQuestion();

const items = computed(() => getQuestionsREQ.data.value?.items ?? []);
const totalCount = computed(() => getQuestionsREQ.data.value?.totalCount ?? 0);
const faqsCount = computed(() => getFaqsREQ.data.value?.length ?? 0);

const answeringId = ref<string | null>(null);
const deletingId = ref<string | null>(null);

async function onAnswer(questionId: string) {
  answeringId.value = questionId;
  await answerREQ.fetchREQ(tour_id, questionId, { ...params.value });
  answeringId.value = null;

  if (answerREQ.status.value === "success") {
    appToast.success("تم تسجيل الرد");
  } else if (answerREQ.status.value === "error") {
    appToast.error("خطأ", mutationErrorDescription(answerREQ.error.value));
  }
}

function openCreateFaqFromQuestion(question: TournamentUserQuestion) {
  overlay
    .create(AddFaqModal, {
      props: {
        tourId: tour_id,
        defaultAppearOrder: faqsCount.value,
        initialQuestion: question.question,
      },
    })
    .open();
}

const { confirmDelete } = useConfirmDelete();

function onDeleteQuestion(question: TournamentUserQuestion) {
  return confirmDelete({
    message: "هل أنت متأكد من حذف هذا السؤال؟",
    action: async () => {
      deletingId.value = question.id;
      await deleteREQ.fetchREQ(tour_id, question.id, { ...params.value });
      deletingId.value = null;
      return deleteREQ.status.value === "success";
    },
    errorDescription: () => mutationErrorDescription(deleteREQ.error.value),
  });
}

const contentProps = computed(() => ({
  items: items.value,
  totalCount: totalCount.value,
  pageSize: params.value.pageSize,
  pending: getQuestionsREQ.pending.value,
  error: getQuestionsREQ.error.value,
  canMutate: canMutate.value,
  answeringId: answeringId.value,
  deletingId: deletingId.value,
  answerPending: answerREQ.status.value === "pending",
  deletePending: deleteREQ.status.value === "pending",
}));

const contentEvents = {
  refresh: () => getQuestionsREQ.refresh(),
  search: onSearch,
  answer: onAnswer,
  "create-faq": openCreateFaqFromQuestion,
  delete: onDeleteQuestion,
};
</script>
