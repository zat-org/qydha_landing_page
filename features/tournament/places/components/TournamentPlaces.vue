<template>
  <AppListCard>
    <template #header>
      <AppPageHeader
        title="أماكن البطولة"
        :count="places.length"
        :back-to="`/tournament/${tour_id}`"
      >
        <template #actions>
          <AppAddButton
            v-if="canMutatePlaces"
            label="إضافة مكان تصفيات"
            @click="openAddModal"
          />
        </template>
      </AppPageHeader>
    </template>

    <AppAsyncState
      :loading="getPlacesREQ.pending.value"
      :error="getPlacesREQ.error.value"
      :empty="!places.length"
      loading-text="جاري تحميل الأماكن..."
      error-title="خطأ في تحميل الأماكن"
      empty-icon="i-heroicons-map-pin"
      empty-message="لا توجد أماكن"
      :empty-action-label="canMutatePlaces ? 'إضافة مكان تصفيات' : undefined"
      @retry="getPlacesREQ.refresh()"
      @empty-action="openAddModal"
    >
    <UTabs
      v-model="selectedPlaceId"
      :items="placeTabItems"
      dir="rtl"
      class="w-full min-w-0"
    >
      <template v-for="place in places" :key="place.id" #[`place-${place.id}`]>
        <div class="flex flex-col gap-4 pt-4">
          <div
            class="flex flex-col gap-3 rounded-xl border border-gray-200 bg-gray-50/80 p-4 dark:border-gray-800 dark:bg-gray-950/40 sm:flex-row sm:items-start sm:justify-between"
          >
            <div class="min-w-0 space-y-2">
              <div class="flex flex-wrap items-center gap-2">
                <p class="font-semibold text-gray-900 dark:text-gray-100">
                  {{ place.locationDescription }}
                </p>
                <UBadge
                  :color="place.stageType === 'Final' ? 'primary' : 'neutral'"
                  variant="soft"
                >
                  {{
                    place.stageType === "Final"
                      ? "المرحلة النهائية"
                      : "مرحلة التصفيات"
                  }}
                </UBadge>
              </div>
              <p class="text-sm text-gray-600 dark:text-gray-300">
                {{ formatDateTime(place.startAt) }} — {{ formatDateTime(place.endAt) }}
              </p>
              <div class="flex flex-wrap gap-2 text-xs text-gray-500 dark:text-gray-400">
                <UBadge color="neutral" variant="outline" size="xs">
                  السعة {{ place.availableTablesCount }}
                </UBadge>
                <UBadge color="neutral" variant="outline" size="xs">
                  طاولات {{ place.connectedTablesCount ?? 0 }}
                </UBadge>
                <UBadge color="neutral" variant="outline" size="xs">
                  مجموعات {{ place.connectedGroupsCount ?? 0 }}
                </UBadge>
                <UBadge color="neutral" variant="outline" size="xs">
                  طلبات
                  {{
                    (place.selectedJoinRequestsCount ?? 0) +
                    (place.assignedJoinRequestsCount ?? 0)
                  }}
                </UBadge>
                <UBadge color="neutral" variant="outline" size="xs">
                  فرق {{ place.connectedTeamsCount ?? 0 }}
                </UBadge>
              </div>
            </div>
            <AppRowActions
              variant="solid"
              :edit-label="APP_LABELS.edit"
              :delete-label="APP_LABELS.delete"
              :show-edit="canMutatePlaces && place.stageType === 'Qualification'"
              :show-delete="canDeletePlace(place)"
              :deleting="deleteREQ.status.value === 'pending' && deletingId === place.id"
              @edit="openUpdateModal(place)"
              @delete="onDeletePlace(place)"
            >
              <template #before>
                <UButton
                  color="neutral"
                  variant="soft"
                  icon="i-heroicons-table-cells"
                  :to="`/tournament/${tour_id}/table?placeId=${place.id}`"
                  label="إدارة الطاولات"
                />
              </template>
            </AppRowActions>
          </div>

          <UAccordion
            v-model="openSections"
            type="multiple"
            :items="sectionItems"
            class="w-full rounded-lg border border-gray-200 px-2 dark:border-gray-700"
          >
            <template #tables>
              <PlaceTablesExpand :tour-id="tour_id" :place-id="place.id" />
            </template>
            <template #referees>
              <PlaceRefereesExpand
                :tour-id="tour_id"
                :place-id="place.id"
                :can-mutate="canMutateReferees"
              />
            </template>
            <template #moderators>
              <PlaceModeratorsExpand
                :tour-id="tour_id"
                :place-id="place.id"
                :can-mutate="canMutatePlaceModerators"
              />
            </template>
          </UAccordion>
        </div>
      </template>
    </UTabs>
    </AppAsyncState>
  </AppListCard>
</template>

<script lang="ts" setup>
import type { GetTournamentPlace } from "~/features/tournament/models/place";
import AddPlaceModal from "./AddPlaceModal.vue";
import UpdatePlaceModal from "./UpdatePlaceModal.vue";
import PlaceTablesExpand from "./PlaceTablesExpand.vue";
import PlaceRefereesExpand from "./PlaceRefereesExpand.vue";
import PlaceModeratorsExpand from "./PlaceModeratorsExpand.vue";
import { canMutateTournamentPlaces } from "../utils";
import { TournamentDetailedState } from "~/features/tournament/models/tournament";
import { formatDateTime } from "~/utils/formatDate";
import { useSingleTournament } from "~/features/tournament/detail/composables/api/useSingleTournament";
import { useTournamentPlacesApi } from "~/features/tournament/places/composables/useTournamentPlacesApi";

const overlay = useOverlay();
const route = useRoute();
const { can } = usePermissions();
const tour_id = String(route.params.id ?? "");

const tourREQ = await useSingleTournament().getSingelTournament(tour_id);
const getPlacesREQ = useTournamentPlacesApi().getPlaces(tour_id);
const deleteREQ = useTournamentPlacesApi().deletePlace();

const places = computed(() => getPlacesREQ.data.value ?? []);
const deletingId = ref<string | null>(null);
const selectedPlaceId = ref("");
const openSections = ref(["tables", "referees", "moderators"]);

const placeTabItems = computed(() =>
  places.value.map((place) => ({
    label: place.locationDescription,
    value: place.id,
    slot: `place-${place.id}`,
    icon:
      place.stageType === "Final"
        ? "i-heroicons-flag"
        : "i-heroicons-map-pin",
  })),
);

const sectionItems = [
  {
    label: "الطاولات",
    icon: "i-heroicons-table-cells",
    slot: "tables",
    value: "tables",
  },
  {
    label: "الحكام",
    icon: "i-mdi-account-group",
    slot: "referees",
    value: "referees",
  },
  {
    label: "مشرفو المكان",
    icon: "i-mdi-account-supervisor-outline",
    slot: "moderators",
    value: "moderators",
  },
];

watch(
  places,
  (list) => {
    if (!list.length) {
      selectedPlaceId.value = "";
      return;
    }
    if (!list.some((place) => place.id === selectedPlaceId.value)) {
      selectedPlaceId.value = list[0].id;
    }
  },
  { immediate: true },
);

const canMutatePlaces = computed(
  () =>
    can(PERMISSIONS.places.manage) &&
    canMutateTournamentPlaces(tourREQ.data.value?.tournament?.detailedState),
);

const canMutateReferees = computed(
  () =>
    tourREQ.data.value?.tournament?.detailedState !=
    TournamentDetailedState.Finished,
);

const canMutatePlaceModerators = computed(
  () =>
    can(PERMISSIONS.placeModerators.manage) &&
    tourREQ.data.value?.tournament?.detailedState !=
      TournamentDetailedState.Finished,
);

function canDeletePlace(place: GetTournamentPlace) {
  const joinRequests =
    (place.selectedJoinRequestsCount ?? 0) +
    (place.assignedJoinRequestsCount ?? 0);
  return (
    canMutatePlaces.value &&
    place.stageType === "Qualification" &&
    joinRequests === 0 &&
    (place.connectedTeamsCount ?? 0) === 0
  );
}

function openAddModal() {
  overlay.create(AddPlaceModal, { props: { tourId: tour_id } }).open();
}

function openUpdateModal(place: GetTournamentPlace) {
  overlay
    .create(UpdatePlaceModal, { props: { tourId: tour_id, place } })
    .open();
}

const { confirmDelete } = useConfirmDelete();
function onDeletePlace(place: GetTournamentPlace) {
  return confirmDelete({
    message: `هل أنت متأكد من حذف المكان "${place.locationDescription}"؟ سيتم حذف الطاولات والمجموعات المرتبطة.`,
    action: async () => {
      deletingId.value = place.id;
      await deleteREQ.fetchREQ(tour_id, place.id);
      deletingId.value = null;
      return deleteREQ.status.value === "success";
    },
    errorDescription: () => toErrorMessage(deleteREQ.error.value, "حدث خطأ أثناء حذف المكان"),
  });
}
</script>
