<template>
  <div class="px-1 pb-3">
    <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
      <UBadge color="neutral" variant="soft" size="xs">
        {{ moderators.length }}
      </UBadge>
      <AppAddButton
        v-if="canMutate"
        label="اضافة مشرف"
        size="sm"
        @click="isDrawerOpen = true"
      />
    </div>

    <AppAsyncState
      :loading="getModeratorsREQ.pending.value"
      :error="getModeratorsREQ.error.value"
      error-title="تعذّر تحميل مشرفي المكان"
      @retry="getModeratorsREQ.refresh()"
    >
      <template #loading>
        <AppLoadingState size="sm" text="جاري تحميل مشرفي المكان..." />
      </template>
    <div
      class="overflow-x-auto rounded-xl border border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-900"
    >
      <UTable :data="moderators" :columns="cols" class="min-w-[320px]">
        <template #empty>
          <AppEmptyState message="لا يوجد مشرفون لهذا المكان" compact />
        </template>
        <template #actions-cell="{ row }">
          <UButton
            v-if="canMutate"
            icon="material-symbols:delete"
            color="error"
            variant="soft"
            size="sm"
            :loading="
              deleteREQ.status.value === 'pending' &&
              deletingId === row.original.user.id
            "
            @click="deleteModerator(row.original)"
          />
        </template>
      </UTable>
    </div>
    </AppAsyncState>

    <AppFormDrawer
      v-model:open="isDrawerOpen"
      title="اضافة مشرف مكان"
      description="اضافة مشرف جديد لهذا المكان"
      hide-footer
    >
      <template #body>
        <div class="p-4">
          <AddPlaceModeratorForm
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
import type { PlaceModerator } from "~/features/tournament/models/placeModerator";
import AddPlaceModeratorForm from "./AddPlaceModeratorForm.vue";
import { usePlaceModeratorsApi } from "~/features/tournament/places/composables/usePlaceModeratorsApi";

const props = defineProps<{
  tourId: string;
  placeId: string;
  canMutate?: boolean;
}>();

const appToast = useAppToast();
const isDrawerOpen = ref(false);
const deletingId = ref<string | null>(null);

const getModeratorsREQ = usePlaceModeratorsApi().getPlaceModerators(
  props.tourId,
  props.placeId,
);
const deleteREQ = usePlaceModeratorsApi().deletePlaceModerator();
const moderators = computed(() => getModeratorsREQ.data.value ?? []);

const cols = [
  { accessorKey: "user.username", header: "الاسم" },
  { accessorKey: "user.phone", header: "الهاتف" },
  { accessorKey: "actions", header: "#" },
];

const deleteModerator = async (row: PlaceModerator) => {
  deletingId.value = row.user.id;
  await deleteREQ.fetchREQ(props.tourId, props.placeId, row.user.id);
  deletingId.value = null;

  if (deleteREQ.status.value === "success") {
    appToast.success("تم حذف مشرف المكان بنجاح");
    return;
  }

  appToast.error(
    "تعذّر حذف مشرف المكان",
    toErrorMessage(deleteREQ.error.value, "حدث خطأ أثناء حذف مشرف المكان"),
  );
};
</script>
