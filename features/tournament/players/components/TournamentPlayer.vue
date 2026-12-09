<template>
  <AppListCard>
    <template #header>
      <AppPageHeader title="اللاعبين" :count="total" :back-to="`/tournament/${tour_id}`">
        <template #actions>
          <AppAddButton label="إضافة لاعب" @click="openCreateModal" />
        </template>
      </AppPageHeader>
    </template>
    <UTable
      :data="players"
      :columns="cols"
      class="[&_td]:p-1 [&_th]:p-1"
    >
      <template #empty>
        <AppEmptyState icon="i-heroicons-user-group" message="لا يوجد لاعبون" />
      </template>
      <template #actions-cell="{ row }">
        <AppRowActions
          variant="solid"
          :edit-icon="APP_ICONS.settings"
          @edit="openUpdateModal(row.original)"
          @delete="onDeletePlayer(row.original)"
        />
      </template>
      <template #qydha-cell="{ row }">
        <p v-if="row.original.qydhaUserData">{{ row.original.qydhaUserData.username }}</p>
      </template>
      <template #team-cell="{ row }">
        <p>{{ row.original.teamName || "بدون فريق" }}</p>
      </template>
    </UTable>

    <AppPagination v-model:page="page" :total="total" />
  </AppListCard>
</template>

<script lang="ts" setup>
import type { IPlayer } from "~/features/tournament/models/tournamentTeam";
import CreatePlayerModal from "./CreatePlayerModal.vue";
import UpdatePlayerModal from "./updatePlayerModal.vue";
import { useTournamentPlayer } from "~/features/tournament/players/composables/tournamentPlayer";

const route = useRoute();
const overlay = useOverlay();
const tour_id = route.params.id.toString();
const getplayerREQ = await useTournamentPlayer().getPlayer();

const page = ref(1);
const total = ref(0);
await getplayerREQ.fetchREQ(tour_id, null);
if (getplayerREQ.status.value == "success") {
  page.value = getplayerREQ.data.value?.currentPage ?? 1;
  total.value = getplayerREQ.data.value?.totalCount ?? 0;
}
watch(page, async () => {
  await getplayerREQ.fetchREQ(tour_id, null, page.value);
  total.value = getplayerREQ.data.value?.totalCount ?? 0;
});

const cols = [
  { accessorKey: "name", header: "الاسم" },
  { accessorKey: "phone", header: "الهاتف" },
  { accessorKey: "email", header: "البريد الإلكتروني" },
  { id: "qydha", header: "قيدها" },
  { id: "team", header: "الفريق" },
  { id: "actions", header: APP_LABELS.actions },
];

const players = computed(() => getplayerREQ.data.value?.items ?? []);
const openCreateModal = () => {
  overlay.create(CreatePlayerModal).open();
};
const deleteREQ = await useTournamentPlayer().deletePlayer();
const { confirmDelete } = useConfirmDelete();
const onDeletePlayer = (row: IPlayer) =>
  confirmDelete({
    message: `هل أنت متأكد من حذف اللاعب "${row.name}"؟`,
    action: async () => {
      await deleteREQ.fetchREQ(row.tournamentId, row.id);
      return deleteREQ.status.value == "success";
    },
    errorDescription: () => toErrorMessage(deleteREQ.error.value),
  });
const openUpdateModal = (row: IPlayer) => {
  overlay.create(UpdatePlayerModal, { props: { player: row } }).open();
};
</script>
