<template>
  <AppListCard>
    <template #header>
      <AppPageHeader title="البطولات">
        <template #actions>
          <UButton
            v-if="can(PERMISSIONS.tournamentRequests.read)"
            variant="outline"
            color="primary"
            icon="i-heroicons-clipboard-document-list"
            to="/tournament/request"
            label="الطلبات"
            class="px-6"
          />
        </template>
        <template #filters>
          <div class="flex flex-col md:flex-row gap-4 items-center w-full">
            <AppSelectFilter
              v-model="filters.States"
              label="الحالة"
              field-class="flex-1 w-full"
              :items="stateOptions"
              class="w-full"
              placeholder="تصفية حسب الحالة"
              multiple
            />
            <AppSelectFilter
              v-model="filters.OrderByStartAtDirection"
              label="ترتيب بتاريخ البطولة"
              field-class="flex-1 w-full"
              :items="OrderStartAtOptions"
              class="w-full"
              placeholder="ترتيب بتاريخ البطولة"
            />
          </div>
        </template>
      </AppPageHeader>
    </template>

    <div class="flex flex-col flex-1">
      <AppAsyncState
        :status="getReq.status.value"
        :error="getReq.error.value"
        :empty="!data.length"
        error-title="حدث خطأ في جلب بيانات البطولات"
        @retry="getReq.refresh()"
      >
        <template #empty>
          <AppEmptyState
            message="لا توجد بطولات متاحة"
            description="ابدأ بإنشاء بطولة جديدة"
            class="min-h-[400px]"
          >
            <UButton
              to="/tournament/request/add"
              :icon="APP_ICONS.add"
              size="lg"
              color="primary"
              class="px-6"
              label="إضافة طلب بطولة جديدة"
            />
          </AppEmptyState>
        </template>

        <UTable
          :data="data"
          class="flex-1"
          :columns="cols"
          @select="(e, row) => onSelect(row)"
        >
          <template #title-cell="{ row }">
            <div class="flex gap-2 items-center">
              <ClientOnly>
                <UAvatar
                  size="2xl"
                  :src="row.original.logoUrl"
                  :text="row.original.title"
                />
              </ClientOnly>
              <span>{{ row.original.title }} </span>
            </div>
          </template>
          <template #startAt-cell="{ row }">
            <span>
              {{ formatDate(row.original.startAt) }}
            </span>
            :
            <span>
              {{ formatDate(row.original.endAt) }}
            </span>
          </template>
          <template #contactPhone-cell="{ row }">
            <span dir="ltr">
              {{ row.original.contactPhone }}
            </span>
          </template>
          <template #state-cell="{ row }">
            <AppStatusBadge
              :status="row.original.state"
              :map="stateMap"
              variant="outline"
              size="xl"
            />
          </template>
          <template #showInQydha-cell="{ row }">
            <AppStatusBadge
              :status="row.original.showInQydha"
              :map="visibilityMap"
              variant="outline"
              size="xl"
            />
          </template>
          <template #actions-cell="{ row }">
            <div @click.stop>
              <AppRowActions
                v-if="canEdit || canDelete"
                :show-edit="canEdit"
                :show-delete="canDelete"
                :deleting="deletingId === row.original.id"
                :disabled="!!deletingId"
                @edit="navigateTo(`/tournament/${row.original.id}/edit`)"
                @delete="onDeleteTournament(row.original)"
              />
            </div>
          </template>
        </UTable>
        <AppPagination
          v-model:page="filters.PageNumber"
          :total="getReq.data.value?.totalCount"
          :items-per-page="filters.PageSize"
        />
      </AppAsyncState>
    </div>
  </AppListCard>
</template>

<script lang="ts" setup>
import { formatDate } from "~/utils/formatDate";
import type { TableRow } from "@nuxt/ui";
import type { AppStatusMeta } from "~/utils/ui";
import {
  OrderByStartAtDirection,
  TournamentState,
  type GetTournamentParams,
  type Tournament,
} from "~/features/tournament/models/tournament";
import { useAllTournament } from "~/features/tournament/list/composables/useAllTournament";
import { useDeleteTournament } from "~/features/tournament/list/composables/useDeleteTournament";

const {
  getAllTournament,
  getTournamnetStateOptions,
  getTournamnetOrderStartAtOptions,
} = useAllTournament();
const deleteREQ = useDeleteTournament();

const { confirmDelete } = useConfirmDelete();
const deletingId = ref<string | null>(null);

const filters = ref<GetTournamentParams>({
  PageNumber: 1,
  PageSize: 10,
  OrderByStartAtDirection: OrderByStartAtDirection.DESC,
  States: [
    TournamentState.Upcoming,
    TournamentState.Running,
    TournamentState.Finished,
  ],
});

function onSelect(row: TableRow<Tournament>) {
  navigateTo(`/tournament/${row.original.id}`);
}

function onDeleteTournament(tournament: Tournament) {
  return confirmDelete({
    message: `هل أنت متأكد من حذف البطولة "${tournament.title}"؟`,
    action: async () => {
      deletingId.value = tournament.id;
      try {
        await deleteREQ.fetchREQ(tournament.id);
        return deleteREQ.status.value === "success";
      } finally {
        deletingId.value = null;
      }
    },
    errorDescription: () =>
      toErrorMessage(deleteREQ.error.value, "حدث خطأ أثناء حذف البطولة"),
    onSuccess: () => getReq.refresh(),
  });
}

const { can } = usePermissions();
const canEdit = computed(() => can(PERMISSIONS.tournaments.update));
const canDelete = computed(() => can(PERMISSIONS.tournaments.delete));

const getReq = await getAllTournament(filters);
const stateOptions = getTournamnetStateOptions();
const OrderStartAtOptions = getTournamnetOrderStartAtOptions();
const data = computed(() =>
  getReq.status.value == "success" && getReq.data.value
    ? getReq.data.value.items
    : [],
);

const stateMap: Record<string, AppStatusMeta> = Object.fromEntries(
  stateOptions.map((op) => [op.value, { label: op.label, color: op.color }]),
);
const visibilityMap: Record<string, AppStatusMeta> = {
  true: { label: "ظاهر", color: "success" },
  false: { label: "غير ظاهر", color: "neutral" },
};

const cols = [
  { accessorKey: "title", header: "الاسم" },
  { accessorKey: "startAt", header: "التاريخ" },
  { accessorKey: "state", header: "الحالة" },
  { accessorKey: "showInQydha", header: "الظهور علي قيدها" },
  { id: "actions", header: APP_LABELS.actions },
];
</script>
