<template>
  <div class="space-y-6" dir="rtl">
    <article
      class="rounded-xl border border-primary/30 bg-primary/5 p-5 dark:border-primary/40 dark:bg-primary/10"
    >
      <div class="mb-3 flex items-center gap-3">
        <span
          class="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary"
        >
          <UIcon name="i-heroicons-users" class="h-6 w-6" />
        </span>
        <p class="min-w-0 flex-1 text-sm font-semibold text-gray-800 dark:text-gray-200">
          المستخدمون المسجلون حاليًا
        </p>
      </div>
      <p class="text-3xl font-bold text-gray-900 dark:text-white">
        {{ formatCount(data.registeredUsers) }}
      </p>
      <p class="mt-2 text-sm text-gray-600 dark:text-gray-400">
        توزيع العمر والجنس يشمل جميع المستخدمين المسجلين حاليًا، ولا يتأثر بفلتر التاريخ.
      </p>
    </article>

    <section class="space-y-3">
      <h2 class="text-base font-semibold text-gray-900 dark:text-white">
        حسب العمر
      </h2>
      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <article
          v-for="bucket in ageMetrics"
          :key="bucket.key"
          class="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-900"
        >
          <div class="mb-3 flex items-center gap-2">
            <span
              class="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary"
            >
              <UIcon :name="bucket.icon" class="h-5 w-5" />
            </span>
            <div class="min-w-0 flex-1">
              <p class="text-sm text-gray-600 dark:text-gray-400">
                <template v-if="bucket.range">
                  <span class="whitespace-nowrap" :dir="bucket.ltr ? 'ltr' : undefined">{{ bucket.range }}</span>
                  سنة
                </template>
                <template v-else>{{ bucket.label }}</template>
              </p>
              <p
                v-if="bucket.note"
                class="text-xs text-gray-500 dark:text-gray-400"
              >
                {{ bucket.note }}
              </p>
            </div>
          </div>
          <p class="text-2xl font-bold text-gray-900 dark:text-white">
            {{ formatCount(bucket.value) }}
          </p>
        </article>
      </div>
    </section>

    <section class="space-y-3">
      <h2 class="text-base font-semibold text-gray-900 dark:text-white">
        حسب الجنس
      </h2>
      <div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <article
          v-for="bucket in genderMetrics"
          :key="bucket.key"
          class="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-900"
        >
          <div class="mb-3 flex items-center gap-2">
            <span
              class="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary"
            >
              <UIcon :name="bucket.icon" class="h-5 w-5" />
            </span>
            <div class="min-w-0 flex-1">
              <p class="text-sm text-gray-600 dark:text-gray-400">
                {{ bucket.label }}
              </p>
              <p
                v-if="bucket.note"
                class="text-xs text-gray-500 dark:text-gray-400"
              >
                {{ bucket.note }}
              </p>
            </div>
          </div>
          <p class="text-2xl font-bold text-gray-900 dark:text-white">
            {{ formatCount(bucket.value) }}
          </p>
        </article>
      </div>
    </section>
  </div>
</template>

<script lang="ts" setup>
import type {
  UserAgeCounts,
  UserStatistics,
} from "~/models/mainApplicationStatistics";

const props = defineProps<{
  data: UserStatistics;
}>();

function formatCount(value: number) {
  return value.toLocaleString("ar-EG");
}

type Bucket = {
  key: string;
  icon: string;
  value: number;
  label?: string;
  range?: string;
  ltr?: boolean;
  note?: string;
};

const AGE_RANGES: Array<{
  key: Exclude<keyof UserAgeCounts, "undetermined">;
  range: string;
  ltr?: boolean;
}> = [
  { key: "age0To12", range: "0–12" },
  { key: "age12To18", range: "12–18" },
  { key: "age18To24", range: "18–24" },
  { key: "age24To30", range: "24–30" },
  { key: "age30To40", range: "30–40" },
  { key: "age40To50", range: "40–50" },
  { key: "age50Plus", range: "50+", ltr: true },
];

const ageMetrics = computed<Bucket[]>(() => [
  ...AGE_RANGES.map(({ key, range, ltr }) => ({
    key,
    range,
    ltr,
    icon: "i-heroicons-user",
    value: props.data.ageCounts[key],
  })),
  {
    key: "undetermined",
    label: "غير محدد",
    note: "بدون تاريخ ميلاد",
    icon: "i-heroicons-question-mark-circle",
    value: props.data.ageCounts.undetermined,
  },
]);

const genderMetrics = computed<Bucket[]>(() => [
  {
    key: "male",
    label: "ذكر",
    icon: "i-heroicons-user",
    value: props.data.genderCounts.male,
  },
  {
    key: "female",
    label: "أنثى",
    icon: "i-heroicons-user",
    value: props.data.genderCounts.female,
  },
  {
    key: "undetermined",
    label: "غير محدد",
    note: "بدون جنس مسجل",
    icon: "i-heroicons-question-mark-circle",
    value: props.data.genderCounts.undetermined,
  },
]);
</script>
