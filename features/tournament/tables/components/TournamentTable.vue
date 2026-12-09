<template>
  <AppListCard>
    <template #header>
      <AppPageHeader
        title="الطاولات"
        :count="tablesNumber"
        :back-to="`/tournament/${tour_id}`"
      >
        <template #actions>
          <AppAddButton
            v-if="canAddTable"
            label="إضافة طاولة"
            :loading="addTableREQ.status.value == 'pending'"
            @click="openAddModal"
          />
        </template>
        <template #filters>
          <AppSelectFilter
            v-model="selectedPlaceId"
            label="المكان"
            field-class="max-w-xs w-full"
            :items="placeItems"
            placeholder="اختر المكان"
          />
        </template>
      </AppPageHeader>
    </template>

    <AppAsyncState
      :loading="getPlacesREQ.pending.value || getTableREQ.pending.value"
      :error="getPlacesREQ.error.value || getTableREQ.error.value"
      :empty="!selectedPlaceId || !tables.length"
      loading-text="جاري تحميل الطاولات..."
      error-title="خطأ في تحميل الطاولات"
      @retry="retryLoad"
    >
      <template #empty>
        <AppEmptyState
          v-if="!selectedPlaceId"
          icon="i-heroicons-map-pin"
          message="اختر مكاناً لعرض طاولاته"
        />
        <AppEmptyState
          v-else
          icon="i-heroicons-table-cells"
          message="لا توجد طاولات"
          description="ابدأ بإضافة طاولة جديدة"
          :action-label="canAddTable ? 'إضافة طاولة' : undefined"
          @action="openAddModal"
        />
      </template>

      <UTable
        :data="tables"
        :columns="cols"
        :loading="getTableREQ.status.value === 'pending'"
        class="w-full"
      >
        <template #actions-cell="{ row }">
          <AppRowActions
            variant="solid"
            :edit-label="APP_LABELS.edit"
            :delete-label="APP_LABELS.delete"
            :show-delete="(row.original.connectedGamesCount ?? 0) === 0"
            :deleting="deleteREQ.status.value === 'pending'"
            @edit="openUpdateModal(row.original)"
            @delete="onDeleteTable(row.original)"
          />
        </template>
      </UTable>
    </AppAsyncState>

    <template #footer>
      <div class="text-sm text-gray-500 dark:text-gray-400">
        <span v-if="tables.length > 0">
          إجمالي الطاولات: <span class="font-semibold">{{ tables.length }}</span>
        </span>
      </div>
    </template>
  </AppListCard>
</template>

<script lang="ts" setup>
import type { ITable } from '~/features/tournament/models/Table';
import UpdateModal from './UpdateModal.vue';
import AddModal from './AddModal.vue';
import { canAddTournamentTable } from '~/features/tournament/places/utils';
import { useSingleTournament } from '~/features/tournament/detail/composables/api/useSingleTournament';
import { useTournamentPlacesApi } from '~/features/tournament/places/composables/useTournamentPlacesApi';
import { useTournamentTable } from '~/features/tournament/tables/composables/tournamentTable';

const overlay = useOverlay()
const route = useRoute()
const router = useRouter()
const tour_id = route.params.id.toString()
const tourREQ = await useSingleTournament().getSingelTournament(tour_id)

const getPlacesREQ = useTournamentPlacesApi().getPlaces(tour_id)
const selectedPlaceId = ref((route.query.placeId as string) || '')
const getTableREQ = useTournamentTable().getTable(tour_id, selectedPlaceId)
const places = computed(() => getPlacesREQ.data.value || [])

const selectedPlace = computed(
  () => places.value.find((p) => p.id === selectedPlaceId.value) ?? null,
)

const canAddTable = computed(() => {
  return (
    !!selectedPlaceId.value &&
    canAddTournamentTable(
      tourREQ.data.value?.tournament?.detailedState,
      selectedPlace.value?.stageType,
    )
  )
})

const placeItems = computed(() =>
  places.value.map((p) => ({
    label:
      p.stageType === 'Final'
        ? `${p.locationDescription} (نهائي)`
        : p.locationDescription,
    value: p.id,
  })),
)

watch(
  places,
  (list) => {
    if (!list.length) return
    const fromQuery = route.query.placeId?.toString()
    if (fromQuery && list.some((p) => p.id === fromQuery)) {
      selectedPlaceId.value = fromQuery
      return
    }
    if (!selectedPlaceId.value || !list.some((p) => p.id === selectedPlaceId.value)) {
      selectedPlaceId.value = list[0]!.id
    }
  },
  { immediate: true },
)

watch(selectedPlaceId, (id) => {
  if (!id) return
  if (route.query.placeId !== id) {
    void router.replace({ query: { ...route.query, placeId: id } })
  }
})

const tables = computed(() => getTableREQ.data.value || [])
const tablesNumber = computed(() => tables.value?.length || 0)

const cols = [
  { accessorKey: 'name', header: 'الاسم' },
  { accessorKey: 'actions', header: APP_LABELS.actions },
]

function retryLoad() {
  void getPlacesREQ.refresh()
  void getTableREQ.refresh()
}

const deleteREQ = useTournamentTable().deleteTable()
const { confirmDelete } = useConfirmDelete()
const onDeleteTable = (row: ITable) =>
  confirmDelete({
    message: `هل أنت متأكد من حذف الطاولة "${row.name}"؟`,
    action: async () => {
      await deleteREQ.fetchREQ(tour_id, selectedPlaceId.value, row.id)
      return deleteREQ.status.value === 'success'
    },
    errorDescription: () => toErrorMessage(deleteREQ.error.value, 'حدث خطأ أثناء حذف الطاولة'),
  })

const openUpdateModal = (row: ITable) => {
  overlay.create(UpdateModal, { props: { table: row } }).open()
}

const addTableREQ = useTournamentTable().addTable()
const openAddModal = () => {
  if (!selectedPlaceId.value) return
  overlay.create(AddModal, { props: { tourId: tour_id, placeId: selectedPlaceId.value } }).open()
}
</script>
