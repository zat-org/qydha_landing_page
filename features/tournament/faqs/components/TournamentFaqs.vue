<template>
  <AppListCard v-if="!embedded">
    <template #header>
      <AppPageHeader
        title="الأسئلة الشائعة"
        :count="faqs.length"
        :back-to="`/tournament/${tour_id}`"
      >
        <template #actions>
          <AppAddButton v-if="canMutate" label="إضافة سؤال" @click="openAddModal" />
        </template>
      </AppPageHeader>
    </template>
    <TournamentFaqsContent v-bind="contentProps" v-on="contentEvents" />
  </AppListCard>

  <div v-else>
    <div v-if="canMutate" class="mb-4 flex justify-end">
      <AppAddButton label="إضافة سؤال" @click="openAddModal" />
    </div>
    <TournamentFaqsContent v-bind="contentProps" v-on="contentEvents" />
  </div>
</template>

<script lang="ts" setup>
import type { TournamentFaq } from "~/features/tournament/models/faq";
import AddFaqModal from "./AddFaqModal.vue";
import EditFaqModal from "./EditFaqModal.vue";
import TournamentFaqsContent from "./TournamentFaqsContent.vue";
import { TournamentDetailedState } from "~/features/tournament/models/tournament";
import { useSingleTournament } from "~/features/tournament/detail/composables/api/useSingleTournament";
import { useTournamentFaqsApi } from "~/features/tournament/faqs/composables/useTournamentFaqsApi";
import { mutationErrorDescription } from "~/features/tournament/shared/mutationError.utils";

withDefaults(
  defineProps<{
    embedded?: boolean;
  }>(),
  { embedded: false },
);

const overlay = useOverlay();
const route = useRoute();
const { can } = usePermissions();
const tour_id = String(route.params.id ?? "");

const tourREQ = await useSingleTournament().getSingelTournament(tour_id);
if (tourREQ.status.value === "error") {
  navigateTo("/tournament");
}

const getFaqsREQ = useTournamentFaqsApi().getFaqs(tour_id);
const deleteREQ = useTournamentFaqsApi().deleteFaq();

const faqs = computed(() => getFaqsREQ.data.value ?? []);
const deletingId = ref<string | null>(null);

const canMutate = computed(
  () =>
    can(PERMISSIONS.faqs.manage) &&
    tourREQ.data.value?.tournament?.detailedState !=
      TournamentDetailedState.Finished,
);

function openAddModal() {
  overlay
    .create(AddFaqModal, {
      props: { tourId: tour_id, defaultAppearOrder: faqs.value.length },
    })
    .open();
}

function openEditModal(faq: TournamentFaq) {
  overlay
    .create(EditFaqModal, { props: { tourId: tour_id, faq } })
    .open();
}

const { confirmDelete } = useConfirmDelete();

function onDeleteFaq(faq: TournamentFaq) {
  return confirmDelete({
    message: `هل أنت متأكد من حذف السؤال "${faq.question}"؟`,
    action: async () => {
      deletingId.value = faq.id;
      await deleteREQ.fetchREQ(tour_id, faq.id);
      deletingId.value = null;
      return deleteREQ.status.value === "success";
    },
    errorDescription: () => mutationErrorDescription(deleteREQ.error.value),
  });
}

const contentProps = computed(() => ({
  faqs: faqs.value,
  canMutate: canMutate.value,
  pending: getFaqsREQ.pending.value,
  error: getFaqsREQ.error.value,
  deletingId: deletingId.value,
  deletePending: deleteREQ.status.value === "pending",
}));

const contentEvents = {
  refresh: () => getFaqsREQ.refresh(),
  add: openAddModal,
  edit: openEditModal,
  delete: onDeleteFaq,
};
</script>
