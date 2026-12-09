<template>
  <AppListCard v-if="tour">
    <template #header>
      <AppPageHeader
        title="المديرين"
        :count="moderatorsCount"
        :back-to="`/tournament/${tour_id}`"
      >
        <template #actions>
          <AppAddButton v-if="canAssign" label="إضافة مدير" @click="openAddModal" />
        </template>
      </AppPageHeader>
    </template>

    <AppAsyncState
      :status="moderatorsGetREQ.status.value"
      :error="moderatorsGetREQ.error.value"
      loading-text="جاري تحميل المديرين..."
      error-title="خطأ في تحميل المديرين"
      @retry="moderatorsGetREQ.refresh()"
    >
    <UTable :data="moderators" :columns="cols" hover class="flex-1">
      <template #empty>
        <AppEmptyState
          icon="i-mdi-account-supervisor-outline"
          message="لا يوجد مديرين"
          :action-label="canAssign ? 'إضافة مدير' : undefined"
          @action="openAddModal"
        />
      </template>
      <template #permissions-cell="{ row }">
        <div class="flex flex-wrap gap-1">
          <UBadge
            v-for="perm in row.original.permissions"
            :key="perm"
            size="xs"
            variant="soft"
          >
            {{ perm }}
          </UBadge>
        </div>
      </template>
      <template #actions-cell="{ row }">
        <AppRowActions
          v-if="canAssign"
          :edit-icon="APP_ICONS.settings"
          @edit="openUpdateModal(row.original)"
          @delete="onDeleteModerator(row.original)"
        />
      </template>
    </UTable>
    </AppAsyncState>
  </AppListCard>
</template>

<script lang="ts" setup>
import type { IModerator } from "~/features/tournament/models/tournamentModeratorr";
import { TournamentDetailedState } from "~/features/tournament/models/tournament";
import AddModal from "./AddModal.vue";
import EditModal from "./EditModal.vue";
import { useSingleTournament } from "~/features/tournament/detail/composables/api/useSingleTournament";
import { useTournamentModerator } from "~/features/tournament/moderators/composables/tournamentModerator";

const route = useRoute();
const overlay = useOverlay();
const { can } = usePermissions();
const tour_id = route.params.id?.toString() || "";

const tourREQ = await useSingleTournament().getSingelTournament(tour_id);
if (tourREQ.status.value == "error") {
  navigateTo("/tournament");
}

const tour = computed(() => tourREQ.data.value?.tournament);

const canAssign = computed(
  () =>
    can(PERMISSIONS.moderators.manage) &&
    tour.value?.detailedState != TournamentDetailedState.Finished,
);

const moderatorsGetREQ = await useTournamentModerator().getAllmoderators();
await moderatorsGetREQ.fetchREQ(tour_id);

const moderators = computed(() => moderatorsGetREQ.data.value ?? []);
const moderatorsCount = computed(() => moderators.value.length);

const cols = [
  { accessorKey: "user.username", header: "الاسم" },
  { accessorKey: "user.phone", header: "الهاتف" },
  { accessorKey: "permissions", header: "الصلاحيات" },
  { accessorKey: "actions", header: APP_LABELS.actions },
];

function openAddModal() {
  overlay.create(AddModal).open();
}

function openUpdateModal(row: IModerator) {
  overlay.create(EditModal, { props: { moderator: row } }).open();
}

const deletModeratorREQ = await useTournamentModerator().deleteModerator();
const { confirmDelete } = useConfirmDelete();

function onDeleteModerator(row: IModerator) {
  return confirmDelete({
    message: `هل أنت متأكد من حذف المدير "${row.user.username}"؟`,
    successTitle: "تم حذف المدير بنجاح",
    action: async () => {
      await deletModeratorREQ.fetchREQ(tour_id, row.user.id);
      return deletModeratorREQ.status.value == "success";
    },
    errorDescription: () => toErrorMessage(deletModeratorREQ.error.value),
  });
}
</script>
