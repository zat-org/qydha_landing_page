<template>
  <div class="mx-auto w-full max-w-6xl space-y-6 p-4 sm:p-6" dir="rtl">
    <div class="flex flex-wrap items-start justify-between gap-4">
      <div class="space-y-1">
        <h1 class="text-2xl font-bold text-gray-900 dark:text-white">
          إحصائيات التطبيق
        </h1>
        <p
          v-if="data?.snapshotUpdatedAt"
          class="text-sm text-gray-500 dark:text-gray-400"
        >
          آخر تحديث للبيانات: {{ formatSnapshotAt(data.snapshotUpdatedAt) }}
        </p>
      </div>
      <UButton
        color="primary"
        variant="soft"
        icon="i-heroicons-arrow-path"
        :loading="pending"
        @click="refresh"
      >
        تحديث
      </UButton>
    </div>

    <div
      v-if="pending && !data"
      class="flex flex-col items-center justify-center py-16"
    >
      <UIcon
        name="i-heroicons-arrow-path"
        class="mb-4 h-12 w-12 animate-spin text-primary"
      />
      <p class="text-lg text-gray-600 dark:text-gray-400">
        جاري تحميل الإحصائيات
      </p>
    </div>

    <div
      v-else-if="error"
      class="flex flex-col items-center justify-center py-16"
    >
      <UIcon name="i-mdi-alert-circle" class="mb-4 h-16 w-16 text-red-500" />
      <p class="max-w-md text-center text-lg text-gray-600 dark:text-gray-400">
        {{ errorMessage }}
      </p>
      <UButton class="mt-4" color="primary" variant="soft" @click="refresh">
        إعادة المحاولة
      </UButton>
    </div>

    <template v-else-if="data">
      <UCard
        class="border border-emerald-200/70 bg-gradient-to-l from-emerald-50 to-teal-50 dark:border-emerald-800/40 dark:from-emerald-950/40 dark:to-teal-950/30"
      >
        <div class="flex flex-wrap items-center justify-between gap-4">
          <div class="space-y-1">
            <p class="text-sm font-medium text-emerald-700 dark:text-emerald-300">
              المستخدمون النشطون حالياً
            </p>
            <p class="text-sm text-emerald-600/80 dark:text-emerald-400/80">
              خلال آخر 30 دقيقة (تحديث لحظي)
            </p>
          </div>
          <p
            class="text-4xl font-bold tracking-tight text-emerald-700 dark:text-emerald-300"
          >
            {{ formatCount(data.currentActiveUsers) }}
          </p>
        </div>
      </UCard>

      <section class="space-y-3">
        <h2 class="text-lg font-semibold text-gray-900 dark:text-white">
          المستخدمون
        </h2>
        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div
            v-for="metric in userMetrics"
            :key="metric.key"
            class="rounded-lg bg-gradient-to-r from-blue-50 to-blue-100 p-4 text-center dark:from-blue-900/20 dark:to-blue-800/20"
          >
            <div class="text-2xl font-bold text-blue-600 dark:text-blue-400">
              {{ formatCount(metric.value) }}
            </div>
            <div class="mt-1 text-sm text-gray-600 dark:text-gray-400">
              {{ metric.label }}
            </div>
          </div>
        </div>
      </section>

      <section class="space-y-3">
        <h2 class="text-lg font-semibold text-gray-900 dark:text-white">
          التحميلات
        </h2>
        <p class="text-sm text-gray-500 dark:text-gray-400">
          أرقام Firebase Analytics لحدث
          <span class="font-medium">first_open</span>
          كمؤشر تقريبي للتثبيت، وليست تقارير متجر App Store أو Google Play.
          قد يختلف «كل المستخدمين» عن إجمالي التحميلات لأن الأول يعد مستخدمين
          مميزين والثاني يعد الأحداث.
        </p>
        <div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div
            v-for="metric in downloadMetrics"
            :key="metric.key"
            class="rounded-lg bg-gradient-to-r from-sky-50 to-cyan-100 p-4 text-center dark:from-sky-900/20 dark:to-cyan-800/20"
          >
            <div class="text-2xl font-bold text-sky-600 dark:text-sky-400">
              {{ formatCount(metric.value) }}
            </div>
            <div class="mt-1 text-sm text-gray-600 dark:text-gray-400">
              {{ metric.label }}
            </div>
          </div>
        </div>
      </section>

      <section class="space-y-3">
        <h2 class="text-lg font-semibold text-gray-900 dark:text-white">
          الألعاب المنتهية
        </h2>
        <div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div
            v-for="metric in finishedGameMetrics"
            :key="metric.key"
            class="rounded-lg bg-gradient-to-r from-violet-50 to-purple-100 p-4 text-center dark:from-violet-900/20 dark:to-purple-800/20"
          >
            <div class="text-2xl font-bold text-violet-600 dark:text-violet-400">
              {{ formatCount(metric.value) }}
            </div>
            <div class="mt-1 text-sm text-gray-600 dark:text-gray-400">
              {{ metric.label }}
            </div>
          </div>
        </div>
      </section>

      <section class="space-y-3">
        <h2 class="text-lg font-semibold text-gray-900 dark:text-white">
          إجمالي الألعاب
        </h2>
        <div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div
            v-for="metric in totalGameMetrics"
            :key="metric.key"
            class="rounded-lg bg-gradient-to-r from-amber-50 to-orange-100 p-4 text-center dark:from-amber-900/20 dark:to-orange-800/20"
          >
            <div class="text-2xl font-bold text-amber-600 dark:text-amber-400">
              {{ formatCount(metric.value) }}
            </div>
            <div class="mt-1 text-sm text-gray-600 dark:text-gray-400">
              {{ metric.label }}
            </div>
          </div>
        </div>
      </section>
    </template>
  </div>
</template>

<script lang="ts" setup>
import type { MainApplicationStatistics } from "~/models/mainApplicationStatistics";

const { data, pending, error, refresh } = await useMainApplicationStatistics();

const UNAVAILABLE_MESSAGE = "إحصائيات التطبيق غير متاحة حاليًا";
const GENERIC_ERROR_MESSAGE = "حدث خطأ أثناء تحميل الإحصائيات";

type Metric = {
  key: string;
  label: string;
  value: number;
};

function formatCount(value: number) {
  return value.toLocaleString("ar-EG");
}

function formatSnapshotAt(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("ar-EG", {
    timeZone: "Asia/Riyadh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

const isUnavailable = computed(() => {
  const err = error.value as
    | {
        statusCode?: number;
        data?: { code?: string; message?: string };
        message?: string;
      }
    | null
    | undefined;
  if (!err) return false;
  return (
    err.statusCode === 503 || err.data?.code === "StatisticsUnavailable"
  );
});

const errorMessage = computed(() => {
  const err = error.value as
    | {
        data?: { message?: string };
        message?: string;
      }
    | null
    | undefined;
  if (!err) return GENERIC_ERROR_MESSAGE;
  if (isUnavailable.value) {
    return err.data?.message || err.message || UNAVAILABLE_MESSAGE;
  }
  return err.data?.message || err.message || GENERIC_ERROR_MESSAGE;
});

function metricsFrom(
  stats: MainApplicationStatistics,
  entries: Array<{ key: keyof MainApplicationStatistics; label: string }>,
): Metric[] {
  return entries.map(({ key, label }) => ({
    key,
    label,
    value: Number(stats[key]) || 0,
  }));
}

const userMetrics = computed(() =>
  data.value
    ? metricsFrom(data.value, [
        { key: "registeredUsers", label: "المستخدمون المسجلون" },
        { key: "allUsers", label: "كل المستخدمين (GA4)" },
      ])
    : [],
);

const downloadMetrics = computed(() =>
  data.value
    ? metricsFrom(data.value, [
        { key: "iosDownloads", label: "تحميلات iOS" },
        { key: "androidDownloads", label: "تحميلات Android" },
        { key: "totalDownloads", label: "إجمالي التحميلات" },
      ])
    : [],
);

const finishedGameMetrics = computed(() =>
  data.value
    ? metricsFrom(data.value, [
        { key: "finishedBalootGames", label: "بلوت منتهية" },
        { key: "finishedHandGames", label: "هند منتهية" },
        { key: "totalFinishedGames", label: "إجمالي المنتهية" },
      ])
    : [],
);

const totalGameMetrics = computed(() =>
  data.value
    ? metricsFrom(data.value, [
        { key: "totalBalootGames", label: "كل ألعاب البلوت" },
        { key: "totalHandGames", label: "كل ألعاب الهند" },
        { key: "totalGames", label: "إجمالي الألعاب" },
      ])
    : [],
);

let pollTimer: ReturnType<typeof setInterval> | undefined;

onMounted(() => {
  pollTimer = setInterval(() => {
    void refresh();
  }, 60_000);
});

onBeforeUnmount(() => {
  if (pollTimer) clearInterval(pollTimer);
});
</script>
