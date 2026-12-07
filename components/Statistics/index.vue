<template>
  <div class="mx-auto w-full max-w-6xl space-y-8 p-4 sm:p-6" dir="rtl">
    <header class="flex flex-wrap items-start justify-between gap-4">
      <div class="space-y-1">
        <h1 class="text-2xl font-bold text-gray-900 dark:text-white">
          إحصائيات التطبيق
        </h1>
        <p
          v-if="data?.snapshotUpdatedAt"
          class="text-sm text-gray-500 dark:text-gray-400"
        >
          آخر تحديث: {{ formatSnapshotAt(data.snapshotUpdatedAt) }}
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
    </header>

    <div
      v-if="pending && !data"
      class="flex flex-col items-center justify-center py-16"
      role="status"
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
      role="alert"
    >
      <UIcon
        name="i-heroicons-exclamation-circle"
        class="mb-4 h-16 w-16 text-red-500"
      />
      <p class="max-w-md text-center text-lg text-gray-600 dark:text-gray-400">
        {{ errorMessage }}
      </p>
      <UButton class="mt-4" color="primary" variant="soft" @click="refresh">
        إعادة المحاولة
      </UButton>
    </div>

    <template v-else-if="data">
      <UCard
        class="border border-amber-200/80 bg-gradient-to-l from-amber-50 to-orange-50 dark:border-amber-800/40 dark:from-amber-950/40 dark:to-orange-950/30"
      >
        <div class="flex flex-wrap items-center justify-between gap-4">
          <div class="flex items-center gap-3">
            <span
              class="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300"
            >
              <UIcon name="i-heroicons-bolt" class="h-6 w-6" />
            </span>
            <div class="space-y-1">
              <p class="text-sm font-medium text-amber-800 dark:text-amber-200">
                المستخدمون النشطون حالياً
              </p>
              <p class="text-sm text-amber-700/80 dark:text-amber-300/80">
                خلال آخر 30 دقيقة (تحديث لحظي)
              </p>
            </div>
          </div>
          <p
            class="text-4xl font-bold tracking-tight text-amber-800 dark:text-amber-200"
          >
            {{ formatCount(data.currentActiveUsers) }}
          </p>
        </div>
      </UCard>

      <section class="space-y-3">
        <div class="flex items-center gap-2">
          <UIcon
            name="i-heroicons-users"
            class="h-5 w-5 text-primary"
          />
          <h2 class="text-lg font-semibold text-gray-900 dark:text-white">
            المستخدمون
          </h2>
        </div>
        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <article
            v-for="metric in userMetrics"
            :key="metric.key"
            class="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-900"
          >
            <div class="mb-3 flex items-center gap-2">
              <span
                class="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary"
              >
                <UIcon :name="metric.icon" class="h-5 w-5" />
              </span>
              <p class="text-sm text-gray-600 dark:text-gray-400">
                {{ metric.label }}
              </p>
            </div>
            <p class="text-2xl font-bold text-gray-900 dark:text-white">
              {{ formatCount(metric.value) }}
            </p>
          </article>
        </div>
      </section>

      <section class="space-y-3">
        <div class="flex items-center gap-2">
          <UIcon
            name="i-heroicons-arrow-down-tray"
            class="h-5 w-5 text-sky-600 dark:text-sky-400"
          />
          <h2 class="text-lg font-semibold text-gray-900 dark:text-white">
            التحميلات
          </h2>
        </div>
        <div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <article
            v-for="metric in downloadMetrics"
            :key="metric.key"
            class="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-900"
          >
            <div class="mb-3 flex items-center gap-2">
              <span
                class="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-sky-50 text-sky-600 dark:bg-sky-950/40 dark:text-sky-400"
              >
                <UIcon :name="metric.icon" class="h-5 w-5" />
              </span>
              <p class="text-sm text-gray-600 dark:text-gray-400">
                {{ metric.label }}
              </p>
            </div>
            <p class="text-2xl font-bold text-gray-900 dark:text-white">
              {{ formatCount(metric.value) }}
            </p>
          </article>
        </div>
      </section>

      <section class="space-y-4">
        <div class="flex items-center gap-2">
          <UIcon
            name="i-heroicons-puzzle-piece"
            class="h-5 w-5 text-violet-600 dark:text-violet-400"
          />
          <h2 class="text-lg font-semibold text-gray-900 dark:text-white">
            الألعاب
          </h2>
        </div>

        <div class="space-y-3">
          <h3 class="text-sm font-semibold text-gray-700 dark:text-gray-300">
            بلوت
          </h3>
          <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <article
              v-for="metric in balootMetrics"
              :key="metric.key"
              class="rounded-xl border border-violet-200/70 bg-violet-50/60 p-4 dark:border-violet-800/40 dark:bg-violet-950/20"
            >
              <div class="mb-3 flex items-center gap-2">
                <span
                  class="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-violet-100 text-violet-700 dark:bg-violet-900/50 dark:text-violet-300"
                >
                  <UIcon :name="metric.icon" class="h-5 w-5" />
                </span>
                <p class="text-sm text-gray-600 dark:text-gray-400">
                  {{ metric.label }}
                </p>
              </div>
              <p class="text-2xl font-bold text-violet-700 dark:text-violet-300">
                {{ formatCount(metric.value) }}
              </p>
            </article>
          </div>
        </div>

        <div class="space-y-3">
          <h3 class="text-sm font-semibold text-gray-700 dark:text-gray-300">
            هند
          </h3>
          <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <article
              v-for="metric in handMetrics"
              :key="metric.key"
              class="rounded-xl border border-emerald-200/70 bg-emerald-50/60 p-4 dark:border-emerald-800/40 dark:bg-emerald-950/20"
            >
              <div class="mb-3 flex items-center gap-2">
                <span
                  class="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300"
                >
                  <UIcon :name="metric.icon" class="h-5 w-5" />
                </span>
                <p class="text-sm text-gray-600 dark:text-gray-400">
                  {{ metric.label }}
                </p>
              </div>
              <p
                class="text-2xl font-bold text-emerald-700 dark:text-emerald-300"
              >
                {{ formatCount(metric.value) }}
              </p>
            </article>
          </div>
        </div>

        <div class="space-y-3">
          <h3 class="text-sm font-semibold text-gray-700 dark:text-gray-300">
            الإجماليات
          </h3>
          <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <article
              v-for="metric in totalGameMetrics"
              :key="metric.key"
              class="rounded-xl border border-amber-200/70 bg-amber-50/70 p-4 dark:border-amber-800/40 dark:bg-amber-950/20"
            >
              <div class="mb-3 flex items-center gap-2">
                <span
                  class="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300"
                >
                  <UIcon :name="metric.icon" class="h-5 w-5" />
                </span>
                <p class="text-sm text-gray-600 dark:text-gray-400">
                  {{ metric.label }}
                </p>
              </div>
              <p class="text-2xl font-bold text-amber-700 dark:text-amber-300">
                {{ formatCount(metric.value) }}
              </p>
            </article>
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
  icon: string;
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
  entries: Array<{
    key: keyof MainApplicationStatistics;
    label: string;
    icon: string;
  }>,
): Metric[] {
  return entries.map(({ key, label, icon }) => ({
    key,
    label,
    icon,
    value: Number(stats[key]) || 0,
  }));
}

const userMetrics = computed(() =>
  data.value
    ? metricsFrom(data.value, [
        {
          key: "registeredUsers",
          label: "المستخدمون المسجلون",
          icon: "i-heroicons-user-plus",
        },
        {
          key: "allUsers",
          label: "كل المستخدمين (GA4)",
          icon: "i-heroicons-globe-alt",
        },
      ])
    : [],
);

const downloadMetrics = computed(() =>
  data.value
    ? metricsFrom(data.value, [
        {
          key: "iosDownloads",
          label: "تحميلات iOS",
          icon: "i-heroicons-device-phone-mobile",
        },
        {
          key: "androidDownloads",
          label: "تحميلات Android",
          icon: "i-heroicons-device-tablet",
        },
        {
          key: "totalDownloads",
          label: "إجمالي التحميلات",
          icon: "i-heroicons-arrow-down-tray",
        },
      ])
    : [],
);

const balootMetrics = computed(() =>
  data.value
    ? metricsFrom(data.value, [
        {
          key: "finishedBalootGames",
          label: "بلوت منتهية",
          icon: "i-heroicons-check-circle",
        },
        {
          key: "totalBalootGames",
          label: "كل ألعاب البلوت",
          icon: "i-heroicons-squares-2x2",
        },
      ])
    : [],
);

const handMetrics = computed(() =>
  data.value
    ? metricsFrom(data.value, [
        {
          key: "finishedHandGames",
          label: "هند منتهية",
          icon: "i-heroicons-check-badge",
        },
        {
          key: "totalHandGames",
          label: "كل ألعاب الهند",
          icon: "i-heroicons-rectangle-stack",
        },
      ])
    : [],
);

const totalGameMetrics = computed(() =>
  data.value
    ? metricsFrom(data.value, [
        {
          key: "totalFinishedGames",
          label: "إجمالي المنتهية",
          icon: "i-heroicons-flag",
        },
        {
          key: "totalGames",
          label: "إجمالي الألعاب",
          icon: "i-heroicons-chart-bar",
        },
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
