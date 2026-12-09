<template>
  <div class="px-1 pb-3">
    <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
      <UBadge color="neutral" variant="soft" size="xs">
        {{ referees.length }}
      </UBadge>
      <AppAddButton
        v-if="canMutate"
        label="اضافة حكم"
        size="sm"
        @click="isDrawerOpen = true"
      />
    </div>

    <AppAsyncState
      :loading="getRefereesREQ.pending.value"
      :error="getRefereesREQ.error.value"
      error-title="تعذّر تحميل الحكام"
      @retry="getRefereesREQ.refresh()"
    >
      <template #loading>
        <AppLoadingState size="sm" text="جاري تحميل الحكام..." />
      </template>
    <div
      class="overflow-x-auto rounded-xl border border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-900"
    >
      <UTable :data="referees" :columns="cols" class="min-w-[320px]">
        <template #empty>
          <AppEmptyState message="لا يوجد حكام" compact />
        </template>
        <template #connectedGamesCount-cell="{ row }">
          {{ row.original.connectedGamesCount ?? 0 }}
        </template>
        <template #actions-cell="{ row }">
          <UButton
            v-if="canMutate && row.original.connectedGamesCount === 0"
            icon="material-symbols:delete"
            color="error"
            variant="soft"
            size="sm"
            :loading="
              deleteREQ.status.value === 'pending' &&
              deletingId === row.original.id
            "
            @click="deleteReferee(row.original)"
          />
        </template>
      </UTable>
    </div>
    </AppAsyncState>

    <AppFormDrawer
      v-model:open="isDrawerOpen"
      title="اضافة حكم"
      description="اضافة حكم جديد لهذا المكان"
      hide-footer
    >
      <template #body>
        <div class="p-4">
          <RefereeAddForm
            :tour-id="tourId"
            :place-id="placeId"
            @close="isDrawerOpen = false"
          />
        </div>
      </template>
    </AppFormDrawer>
  </div>
</template>

<script lang="ts" setup>
import type { IRefre } from "~/features/tournament/models/Refre";
import RefereeAddForm from "~/features/tournament/referees/components/AddForm.vue";
import { useTournamentRefree } from "~/features/tournament/referees/composables/tournamentRefree";

const props = defineProps<{
  tourId: string;
  placeId: string;
  canMutate?: boolean;
}>();

const appToast = useAppToast();
const isDrawerOpen = ref(false);
const deletingId = ref<string | null>(null);

const getRefereesREQ = useTournamentRefree().getTournamentRefree(
  props.tourId,
  props.placeId,
);
const deleteREQ = useTournamentRefree().deleteTourRefree();
const referees = computed(() => getRefereesREQ.data.value ?? []);

const cols = [
  { accessorKey: "username", header: "الاسم" },
  { accessorKey: "phone", header: "الهاتف" },
  { accessorKey: "connectedGamesCount", header: "مباريات متصلة" },
  { accessorKey: "actions", header: "#" },
];

const deleteReferee = async (row: IRefre) => {
  deletingId.value = row.id;
  await deleteREQ.fetchREQ(props.tourId, props.placeId, row.id);
  deletingId.value = null;

  if (deleteREQ.status.value === "success") {
    appToast.success("تم حذف الحكم بنجاح");
    return;
  }

  appToast.error(
    "تعذّر حذف الحكم",
    deleteREQ.error.value?.message ||
      "لا يمكن حذف الحكم وهو مرتبط بمباراة في هذا المكان",
  );
};
</script>
