<template>
  <UModal
    v-model:open="open"
    title="سجل التغييرات"
    description="كل إضافة وتعديل للنقاط والظهور مع الوقت"
    :ui="{ content: 'max-w-4xl w-[95vw]' }"
  >
    <template #body>
      <div class="flex max-h-[75vh] flex-col gap-3">
        <div class="flex flex-col gap-3 sm:flex-row sm:items-end">
          <UFormField label="بحث بالاسم" class="w-full sm:flex-1">
            <UInput
              v-model="nameQuery"
              placeholder="ابحث عن اسم…"
              icon="i-heroicons-magnifying-glass"
              size="md"
              autocomplete="off"
            />
          </UFormField>
          <UFormField
            v-if="nameOptions.length"
            label="الاسم"
            class="w-full sm:w-56"
          >
            <USelect
              v-model="nameFilter"
              :items="nameSelectItems"
              value-key="value"
              label-key="label"
              size="md"
              class="w-full"
            />
          </UFormField>
        </div>

        <div v-if="availableTypes.length" class="flex flex-wrap items-center gap-1.5">
          <span class="ms-0.5 text-xs text-gray-500">النوع:</span>
          <UButton
            label="الكل"
            size="xs"
            :color="typeFilter === 'all' ? 'primary' : 'neutral'"
            :variant="typeFilter === 'all' ? 'solid' : 'soft'"
            @click="typeFilter = 'all'"
          />
          <UButton
            v-for="type in availableTypes"
            :key="type"
            :label="typeLabel(type)"
            size="xs"
            :color="typeFilter === type ? 'primary' : 'neutral'"
            :variant="typeFilter === type ? 'solid' : 'soft'"
            @click="typeFilter = type"
          />
        </div>

        <p class="text-sm text-gray-500">
          <template v-if="!entries.length">لا يوجد سجل بعد.</template>
          <template v-else-if="filtered.length === entries.length">
            {{ entries.length }} إجراء
          </template>
          <template v-else>
            {{ filtered.length }} من {{ entries.length }} إجراء
          </template>
        </p>

        <div
          v-if="pending && !entries.length"
          class="py-8 text-center text-sm text-gray-500"
        >
          جاري التحميل…
        </div>

        <ul
          v-else-if="filtered.length"
          class="flex flex-col divide-y divide-gray-200 overflow-y-auto rounded-lg border border-gray-200 dark:divide-gray-800 dark:border-gray-800"
        >
          <li
            v-for="row in filtered"
            :key="row.id"
            class="grid gap-1 px-3 py-2.5 sm:grid-cols-[7.5rem_1fr_11rem] sm:items-center sm:gap-3"
          >
            <span
              class="inline-flex w-fit shrink-0 items-center rounded-md px-1.5 py-0.5 text-xs font-medium"
              :class="typeClass(row.type)"
            >
              {{ typeLabel(row.type) }}
            </span>
            <p class="min-w-0 text-sm font-medium text-gray-900 dark:text-gray-100">
              {{ row.message }}
            </p>
            <time
              class="text-xs tabular-nums text-gray-500 sm:text-end"
              :datetime="new Date(row.at).toISOString()"
            >
              {{ formatLogTime(row.at) }}
            </time>
          </li>
        </ul>

        <p
          v-else-if="entries.length"
          class="py-8 text-center text-sm text-gray-500"
        >
          لا نتائج مطابقة للتصفية.
        </p>
      </div>
    </template>
    <template #footer>
      <div class="flex w-full items-center justify-between gap-2">
        <UButton
          label="مسح التصفية"
          color="neutral"
          variant="ghost"
          :disabled="!hasFilters"
          @click="clearFilters"
        />
        <UButton
          label="إغلاق"
          color="neutral"
          variant="ghost"
          @click="open = false"
        />
      </div>
    </template>
  </UModal>
</template>

<script lang="ts" setup>
import type { VetoActionLog, VetoLogType } from "~/features/veto/types/actionLog";

const TYPE_ORDER: VetoLogType[] = [
  "add",
  "score",
  "edit",
  "name",
  "visible",
  "visible-all",
  "delete",
  "obs-save",
];

const open = defineModel<boolean>("open", { default: false });

const props = defineProps<{
  entries: VetoActionLog[];
  pending?: boolean;
}>();

const nameQuery = ref("");
const nameFilter = ref("all");
const typeFilter = ref<VetoLogType | "all">("all");

const availableTypes = computed(() => {
  const present = new Set(props.entries.map((row) => row.type));
  return TYPE_ORDER.filter((type) => present.has(type));
});

const nameOptions = computed(() => {
  const names = new Set(
    props.entries.map((row) => row.name.trim()).filter(Boolean),
  );
  return [...names].sort((a, b) => a.localeCompare(b, "ar"));
});

const nameSelectItems = computed(() => [
  { label: "كل الأسماء", value: "all" },
  ...nameOptions.value.map((name) => ({ label: name, value: name })),
]);

const hasFilters = computed(
  () =>
    nameQuery.value.trim() !== "" ||
    nameFilter.value !== "all" ||
    typeFilter.value !== "all",
);

const filtered = computed(() => {
  const q = nameQuery.value.trim().toLowerCase();
  const name = nameFilter.value;
  const type = typeFilter.value;
  return props.entries.filter((row) => {
    if (type !== "all" && row.type !== type) return false;
    if (name !== "all" && row.name !== name) return false;
    if (q && !`${row.name} ${row.message}`.toLowerCase().includes(q)) {
      return false;
    }
    return true;
  });
});

function clearFilters() {
  nameQuery.value = "";
  nameFilter.value = "all";
  typeFilter.value = "all";
}

watch(open, (isOpen) => {
  if (!isOpen) clearFilters();
});

watch(availableTypes, (types) => {
  if (typeFilter.value !== "all" && !types.includes(typeFilter.value)) {
    typeFilter.value = "all";
  }
});

function typeLabel(type: VetoLogType) {
  switch (type) {
    case "add":
      return "إضافة";
    case "delete":
      return "حذف";
    case "score":
      return "نقاط";
    case "name":
      return "اسم";
    case "edit":
      return "تعديل";
    case "visible":
      return "ظهور";
    case "visible-all":
      return "ظهور الكل";
    case "obs-save":
      return "تحديث OBS";
    default:
      return "إجراء";
  }
}

function typeClass(type: VetoLogType) {
  switch (type) {
    case "add":
      return "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300";
    case "delete":
      return "bg-red-500/15 text-red-700 dark:text-red-300";
    case "score":
      return "bg-sky-500/15 text-sky-700 dark:text-sky-300";
    case "visible":
    case "visible-all":
      return "bg-amber-500/15 text-amber-800 dark:text-amber-300";
    case "obs-save":
      return "bg-violet-500/15 text-violet-700 dark:text-violet-300";
    default:
      return "bg-gray-500/15 text-gray-700 dark:text-gray-300";
  }
}

function formatLogTime(at: number) {
  return new Date(at).toLocaleString("ar-EG", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}
</script>
