<template>
  <div class="flex flex-col gap-3">
    <div class="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <UFormField label="بحث بالاسم" class="w-full sm:max-w-sm">
        <UInput
          v-model="search"
          placeholder="ابحث عن اسم…"
          icon="i-heroicons-magnifying-glass"
          size="md"
          autocomplete="off"
          :disabled="tableLocked"
        />
      </UFormField>
      <UButton
        label="إضافة اسم"
        icon="i-heroicons-plus"
        size="md"
        color="primary"
        :disabled="tableLocked"
        @click="emit('add-click')"
      />
    </div>

    <div
      class="flex flex-wrap items-center justify-between gap-2 text-sm text-gray-500"
    >
      <p>
        الإجمالي:
        <span class="font-bold text-gray-800 dark:text-gray-200">{{
          totalAll
        }}</span>
        <template v-if="search.trim()">
          — نتائج البحث:
          <span class="font-bold text-gray-800 dark:text-gray-200">{{
            filteredTotal
          }}</span>
        </template>
      </p>
      <p v-if="filteredTotal > 0">صفحة {{ page }} من {{ pageCount }}</p>
    </div>

    <UAlert
      v-if="error"
      color="error"
      variant="soft"
      :title="error"
      class="max-w-2xl"
    />

    <div
      v-if="pending && !items.length"
      class="py-8 text-center text-sm text-gray-500"
    >
      جاري التحميل…
    </div>

    <div
      v-else
      class="fatwat-table overflow-hidden rounded-lg border border-gray-200 dark:border-gray-800"
    >
      <UTable
        :data="pagedItems"
        :columns="cols"
        hover
        class="w-full"
        :ui="tableUi"
      >
        <template #empty>
          <div class="py-8 text-center text-sm text-gray-500">
            {{
              search.trim()
                ? "لا نتائج مطابقة للبحث."
                : "لا توجد أسماء بعد — أضف اسماً للبدء (النقاط الافتراضية 0)."
            }}
          </div>
        </template>

        <template #name-cell="{ row }">
          <span
            class="block truncate text-sm font-medium text-gray-900 dark:text-gray-100"
          >
            {{ row.original.name }}
          </span>
        </template>

        <template #score-cell="{ row }">
          <div class="flex items-center justify-center gap-1.5">
            <UButton
              icon="i-heroicons-minus"
              color="neutral"
              variant="soft"
              size="xs"
              :loading="isRowScoreLoading(row.original.id)"
              :disabled="
                row.original.score <= 0 || isRowLocked(row.original.id)
              "
              aria-label="إنقاص"
              @click="emit('delta', row.original.id, -1)"
            />
            <span
              class="min-w-8 text-center text-sm font-bold tabular-nums text-gray-900 dark:text-gray-100"
            >
              {{ row.original.score }}
            </span>
            <UButton
              icon="i-heroicons-plus"
              color="primary"
              variant="soft"
              size="xs"
              :loading="isRowScoreLoading(row.original.id)"
              :disabled="isRowLocked(row.original.id)"
              aria-label="زيادة"
              @click="emit('delta', row.original.id, 1)"
            />
          </div>
        </template>

        <template #actions-cell="{ row }">
          <div class="flex items-center justify-end gap-1">
            <UButton
              icon="i-heroicons-pencil-square"
              color="neutral"
              variant="ghost"
              size="xs"
              :disabled="isRowLocked(row.original.id)"
              aria-label="تعديل"
              @click="emit('edit-click', row.original)"
            />
            <UButton
              icon="i-heroicons-trash"
              color="error"
              variant="ghost"
              size="xs"
              :loading="isRowDeleteLoading(row.original.id)"
              :disabled="isRowLocked(row.original.id)"
              aria-label="حذف"
              @click="emit('remove', row.original)"
            />
          </div>
        </template>
      </UTable>
    </div>

    <AppPagination
      v-model:page="page"
      :total="filteredTotal"
      :items-per-page="pageSize"
      hide-on-single-page
      wrapper-class="mt-1"
    />
  </div>
</template>

<script lang="ts" setup>
import type { TableColumn } from "@nuxt/ui";
import type {
  FatwatBusyAction,
  FatwatEntry,
} from "~/composables/useFatwatEntries";

const props = withDefaults(
  defineProps<{
    items: FatwatEntry[];
    pending?: boolean;
    error?: string | null;
    pageSize?: number;
    busyId?: string | null;
    busyAction?: FatwatBusyAction;
  }>(),
  { pageSize: 10, busyId: null, busyAction: null },
);

const emit = defineEmits<{
  "add-click": [];
  "edit-click": [item: FatwatEntry];
  delta: [id: string, delta: number];
  remove: [item: FatwatEntry];
}>();

const search = ref("");
const page = ref(1);

const tableLocked = computed(() => !!props.busyId || props.busyAction === "add");

function isRowLocked(_id: string) {
  // Lock all row actions while any mutation is in flight (prevents double clicks).
  return !!props.busyId || props.busyAction === "add";
}

function isRowScoreLoading(id: string) {
  return props.busyId === id && props.busyAction === "score";
}

function isRowDeleteLoading(id: string) {
  return props.busyId === id && props.busyAction === "delete";
}

const cols: TableColumn<FatwatEntry>[] = [
  {
    accessorKey: "name",
    header: "الاسم",
  },
  {
    accessorKey: "score",
    header: "النقاط",
    meta: { class: { th: "text-center", td: "text-center" } },
  },
  {
    id: "actions",
    header: "الإجراءات",
    meta: { class: { th: "text-end", td: "text-end" } },
  },
];

const tableUi = {
  base: "table-fixed",
  thead: "[&>tr]:bg-gray-50 dark:[&>tr]:bg-gray-900/50",
  th: "px-3 py-2 text-xs font-semibold",
  td: "px-3 py-1.5",
  tr: "h-10",
};

const totalAll = computed(() => props.items.length);

const filteredItems = computed(() => {
  const q = search.value.trim().toLowerCase();
  if (!q) return props.items;
  return props.items.filter((item) => item.name.toLowerCase().includes(q));
});

const filteredTotal = computed(() => filteredItems.value.length);

const pageCount = computed(() =>
  Math.max(1, Math.ceil(filteredTotal.value / props.pageSize)),
);

const pagedItems = computed(() => {
  const start = (page.value - 1) * props.pageSize;
  return filteredItems.value.slice(start, start + props.pageSize);
});

watch(search, () => {
  page.value = 1;
});

watch(filteredTotal, () => {
  if (page.value > pageCount.value) page.value = pageCount.value;
});
</script>

<style scoped>
.fatwat-table :deep(table) {
  table-layout: fixed;
}

.fatwat-table :deep(th:nth-child(1)),
.fatwat-table :deep(td:nth-child(1)) {
  width: 50%;
}

.fatwat-table :deep(th:nth-child(2)),
.fatwat-table :deep(td:nth-child(2)) {
  width: 25%;
}

.fatwat-table :deep(th:nth-child(3)),
.fatwat-table :deep(td:nth-child(3)) {
  width: 25%;
}

.fatwat-table :deep(tbody tr) {
  height: 2.5rem;
}
</style>
