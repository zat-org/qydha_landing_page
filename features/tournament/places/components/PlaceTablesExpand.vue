<template>
  <div class="px-1 pb-3">
    <div class="mb-3">
      <UBadge color="neutral" variant="soft" size="xs">
        {{ tables.length }}
      </UBadge>
    </div>

    <AppAsyncState
      :loading="getTableREQ.pending.value"
      :error="getTableREQ.error.value"
      error-title="تعذّر تحميل الطاولات"
      @retry="getTableREQ.refresh()"
    >
      <template #loading>
        <AppLoadingState size="sm" text="جاري تحميل الطاولات..." />
      </template>
      <div
        class="overflow-x-auto rounded-xl border border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-900"
      >
        <UTable :data="tables" :columns="cols" class="min-w-[320px]">
          <template #empty>
            <AppEmptyState message="لا توجد طاولات" compact />
          </template>
          <template #connectedGamesCount-cell="{ row }">
            {{ row.original.connectedGamesCount ?? 0 }}
          </template>
        </UTable>
      </div>
    </AppAsyncState>
  </div>
</template>

<script lang="ts" setup>
import { useTournamentTable } from "~/features/tournament/tables/composables/tournamentTable";

const props = defineProps<{
  tourId: string;
  placeId: string;
}>();

const getTableREQ = useTournamentTable().getTable(props.tourId, props.placeId);
const tables = computed(() => getTableREQ.data.value ?? []);

const cols = [
  { accessorKey: "name", header: "اسم الطاولة" },
  { accessorKey: "connectedGamesCount", header: "مباريات متصلة" },
];
</script>
