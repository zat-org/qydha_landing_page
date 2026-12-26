<template>
  <section class="space-y-4">
    <div class="flex items-center gap-2">
      <UIcon
        name="i-heroicons-puzzle-piece"
        class="h-5 w-5 text-primary"
      />
      <h3 class="text-lg font-semibold text-gray-900 dark:text-white">
        الحاسبة
      </h3>
    </div>

    <div class="space-y-3">
      <h4 class="text-sm font-semibold text-gray-700 dark:text-gray-300">
        حاسبة البلوت
      </h4>
      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <article
          v-for="metric in balootMetrics"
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
    </div>

    <div class="space-y-3">
      <h4 class="text-sm font-semibold text-gray-700 dark:text-gray-300">
        حاسبة الهند
      </h4>
      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <article
          v-for="metric in handMetrics"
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
    </div>

    <div class="space-y-3">
      <h4 class="text-sm font-semibold text-gray-700 dark:text-gray-300">
        الإجماليات
      </h4>
      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <article
          v-for="metric in totalGameMetrics"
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
    </div>
  </section>
</template>

<script lang="ts" setup>
export type GamesMetric = {
  key: string;
  label: string;
  value: number;
  icon: string;
};

defineProps<{
  balootMetrics: GamesMetric[];
  handMetrics: GamesMetric[];
  totalGameMetrics: GamesMetric[];
}>();

function formatCount(value: number) {
  return value.toLocaleString("ar-EG");
}
</script>
