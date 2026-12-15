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
      class="veto-table overflow-hidden rounded-lg border border-gray-200 dark:border-gray-800"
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
            :class="{ 'opacity-45': row.original.visible === false }"
          >
            {{ row.original.name }}
            <span
              v-if="isDirty(row.original.id)"
              class="ms-1 inline-block size-1.5 shrink-0 rounded-full bg-amber-500 align-middle"
              title="غير محفوظ"
            />
            <span
              v-if="row.original.visible === false"
              class="ms-1 text-xs font-normal text-gray-400"
            >
              (مخفي)
            </span>
          </span>
        </template>

        <template #score-cell="{ row }">
          <div class="relative flex items-center justify-start gap-1.5">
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
              @click="emit('adjust-request', row.original, -1)"
            />
            <span
              class="relative min-w-8 text-center text-sm font-bold tabular-nums text-gray-900 dark:text-gray-100"
              :class="{ 'veto-score-pulse': pulsingId === row.original.id }"
            >
              {{ row.original.score }}
              <span
                v-for="pop in popsFor(row.original.id)"
                :key="pop.key"
                class="veto-score-pop"
                :class="
                  pop.delta > 0
                    ? 'veto-score-pop--up'
                    : 'veto-score-pop--down'
                "
              >
                {{ pop.delta > 0 ? `+${pop.delta}` : pop.delta }}
              </span>
            </span>
            <UButton
              icon="i-heroicons-plus"
              color="primary"
              variant="soft"
              size="xs"
              :loading="isRowScoreLoading(row.original.id)"
              :disabled="isRowLocked(row.original.id)"
              aria-label="زيادة"
              @click="emit('adjust-request', row.original, 1)"
            />
          </div>
        </template>

        <template #visible-header>
          <div class="flex items-center justify-start gap-2">
            <span>الظهور</span>
            <USwitch
              :model-value="allVisible"
              size="sm"
              :disabled="tableLocked || !items.length"
              :aria-label="
                allVisible ? 'إخفاء الكل من الشريط' : 'إظهار الكل في الشريط'
              "
              @update:model-value="onBulkVisibility($event)"
            />
          </div>
        </template>

        <template #visible-cell="{ row }">
          <div class="flex items-center justify-start">
            <USwitch
              :model-value="row.original.visible !== false"
              size="md"
              :disabled="isRowLocked(row.original.id)"
              :aria-label="
                row.original.visible !== false
                  ? 'إخفاء من الشريط'
                  : 'إظهار في الشريط'
              "
              @update:model-value="
                emit('visibility-change', row.original, Boolean($event))
              "
            />
          </div>
        </template>

        <template #actions-cell="{ row }">
          <div class="flex items-center justify-start gap-1">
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
  VetoBusyAction,
  VetoEntry,
} from "~/composables/useVetoEntries";

type ScorePop = { key: string; id: string; delta: number };

const props = withDefaults(
  defineProps<{
    items: VetoEntry[];
    pending?: boolean;
    error?: string | null;
    pageSize?: number;
    busyId?: string | null;
    busyAction?: VetoBusyAction;
    dirtyIds?: string[];
  }>(),
  { pageSize: 20, busyId: null, busyAction: null, dirtyIds: () => [] },
);

const emit = defineEmits<{
  "add-click": [];
  "edit-click": [item: VetoEntry];
  "adjust-request": [item: VetoEntry, direction: 1 | -1];
  "visibility-change": [item: VetoEntry, visible: boolean];
  "show-all": [];
  "hide-all": [];
  remove: [item: VetoEntry];
}>();

const allVisible = computed(
  () =>
    props.items.length > 0 &&
    props.items.every((item) => item.visible !== false),
);

function onBulkVisibility(visible: boolean | unknown) {
  if (Boolean(visible)) emit("show-all");
  else emit("hide-all");
}

const search = ref("");
const page = ref(1);
const pops = ref<ScorePop[]>([]);
const pulsingId = ref<string | null>(null);
const prevScores = ref<Map<string, number>>(new Map());
let popSeq = 0;

const tableLocked = computed(
  () =>
    !!props.busyId ||
    props.busyAction === "add" ||
    props.busyAction === "update",
);

function isRowLocked(_id: string) {
  return (
    !!props.busyId ||
    props.busyAction === "add" ||
    props.busyAction === "update"
  );
}

function isDirty(id: string) {
  return props.dirtyIds.includes(id);
}

function isRowScoreLoading(id: string) {
  return props.busyId === id && props.busyAction === "score";
}

function isRowDeleteLoading(id: string) {
  return props.busyId === id && props.busyAction === "delete";
}

function popsFor(id: string) {
  return pops.value.filter((p) => p.id === id);
}

function pushPop(id: string, delta: number) {
  if (!delta) return;
  const key = `${id}-${++popSeq}`;
  pops.value = [...pops.value, { key, id, delta }];
  pulsingId.value = id;
  window.setTimeout(() => {
    pops.value = pops.value.filter((p) => p.key !== key);
  }, 900);
  window.setTimeout(() => {
    if (pulsingId.value === id) pulsingId.value = null;
  }, 450);
}

watch(
  () => props.items,
  (next) => {
    const map = prevScores.value;
    if (map.size === 0) {
      prevScores.value = new Map(next.map((i) => [i.id, i.score]));
      return;
    }
    for (const item of next) {
      const prev = map.get(item.id);
      if (prev !== undefined && prev !== item.score) {
        pushPop(item.id, item.score - prev);
      }
    }
    prevScores.value = new Map(next.map((i) => [i.id, i.score]));
  },
  { deep: true },
);

const cols: TableColumn<VetoEntry>[] = [
  {
    accessorKey: "name",
    header: "الاسم",
    meta: { class: { th: "text-start", td: "text-start" } },
  },
  {
    accessorKey: "score",
    header: "النقاط",
    meta: { class: { th: "text-start", td: "text-start" } },
  },
  {
    id: "visible",
    accessorKey: "visible",
    header: "",
    meta: { class: { th: "text-start", td: "text-start" } },
  },
  {
    id: "actions",
    header: "الإجراءات",
    meta: { class: { th: "text-start", td: "text-start" } },
  },
];

const tableUi = {
  base: "table-fixed",
  thead: "[&>tr]:bg-gray-50 dark:[&>tr]:bg-gray-900/50",
  th: "px-3 py-2 text-start text-xs font-semibold align-middle",
  td: "px-3 py-1.5 text-start align-middle",
  tr: "h-10",
};

const totalAll = computed(() => props.items.length);

/** Preserve parent order (frozen until تحديث OBS); only apply search. */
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
.veto-table :deep(table) {
  table-layout: fixed;
}

.veto-table :deep(th:nth-child(1)),
.veto-table :deep(td:nth-child(1)) {
  width: 40%;
}

.veto-table :deep(th:nth-child(2)),
.veto-table :deep(td:nth-child(2)) {
  width: 22%;
}

.veto-table :deep(th:nth-child(3)),
.veto-table :deep(td:nth-child(3)) {
  width: 14%;
}

.veto-table :deep(th:nth-child(4)),
.veto-table :deep(td:nth-child(4)) {
  width: 24%;
}

.veto-table :deep(tbody tr) {
  height: 2.5rem;
}

.veto-score-pulse {
  animation: veto-score-pulse 0.45s ease-out;
}

.veto-score-pop {
  position: absolute;
  left: 50%;
  top: 0;
  font-size: 0.85rem;
  font-weight: 800;
  pointer-events: none;
  white-space: nowrap;
  animation: veto-score-pop 0.9s ease-out forwards;
  text-shadow: 0 1px 2px rgb(0 0 0 / 25%);
}

.veto-score-pop--up {
  color: #16a34a;
}

.veto-score-pop--down {
  color: #dc2626;
}

@keyframes veto-score-pulse {
  0% {
    transform: scale(1);
  }
  40% {
    transform: scale(1.35);
  }
  100% {
    transform: scale(1);
  }
}

@keyframes veto-score-pop {
  0% {
    opacity: 0;
    transform: translate(-50%, 0) scale(0.45);
  }
  25% {
    opacity: 1;
    transform: translate(-50%, -10px) scale(1.3);
  }
  100% {
    opacity: 0;
    transform: translate(-50%, -32px) scale(0.85);
  }
}

@media (prefers-reduced-motion: reduce) {
  .veto-score-pulse,
  .veto-score-pop {
    animation: none;
  }
}
</style>
