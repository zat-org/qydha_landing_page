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
            <p class="min-w-0 flex-1 text-sm text-gray-600 dark:text-gray-400">
              {{ bucket.label }}
            </p>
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
            <p class="min-w-0 flex-1 text-sm text-gray-600 dark:text-gray-400">
              {{ bucket.label }}
            </p>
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
import type { UserStatistics } from "~/models/mainApplicationStatistics";

const props = defineProps<{
  data: UserStatistics;
}>();

function formatCount(value: number) {
  return value.toLocaleString("ar-EG");
}

const ageMetrics = computed(() => [
  {
    key: "age0To11",
    label: "0–11 سنة",
    icon: "i-heroicons-user",
    value: props.data.ageCounts.age0To11,
  },
  {
    key: "age12To17",
    label: "12–17 سنة",
    icon: "i-heroicons-user",
    value: props.data.ageCounts.age12To17,
  },
  {
    key: "age18To23",
    label: "18–23 سنة",
    icon: "i-heroicons-user",
    value: props.data.ageCounts.age18To23,
  },
  {
    key: "age24To29",
    label: "24–29 سنة",
    icon: "i-heroicons-user",
    value: props.data.ageCounts.age24To29,
  },
  {
    key: "age30To39",
    label: "30–39 سنة",
    icon: "i-heroicons-user",
    value: props.data.ageCounts.age30To39,
  },
  {
    key: "age40To49",
    label: "40–49 سنة",
    icon: "i-heroicons-user",
    value: props.data.ageCounts.age40To49,
  },
  {
    key: "age50Plus",
    label: "50 سنة فأكثر",
    icon: "i-heroicons-user",
    value: props.data.ageCounts.age50Plus,
  },
  {
    key: "undetermined",
    label: "بدون تاريخ ميلاد",
    icon: "i-heroicons-question-mark-circle",
    value: props.data.ageCounts.undetermined,
  },
]);

const genderMetrics = computed(() => [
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
    label: "بدون جنس مسجل",
    icon: "i-heroicons-question-mark-circle",
    value: props.data.genderCounts.undetermined,
  },
]);
</script>
