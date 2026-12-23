<template>
  <div class="space-y-6" dir="rtl">
    <article
      class="rounded-xl border border-primary/30 bg-primary/5 p-5 dark:border-primary/40 dark:bg-primary/10"
    >
      <div class="mb-3 flex items-center gap-3">
        <span
          class="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary"
        >
          <UIcon name="i-mdi-crown-outline" class="h-6 w-6" />
        </span>
        <p class="min-w-0 flex-1 text-sm font-semibold text-gray-800 dark:text-gray-200">
          إجمالي المستخدمين النشطين (بريميوم)
        </p>
      </div>
      <p class="text-3xl font-bold text-gray-900 dark:text-white">
        {{ formatCount(data.all) }}
      </p>
    </article>

    <section class="space-y-3">
      <h2 class="text-base font-semibold text-gray-900 dark:text-white">
        المشتركون النشطون حسب المصدر
      </h2>

      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <article
          v-for="source in sourceMetrics"
          :key="source.key"
          class="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-900"
        >
          <div class="mb-3 flex items-center gap-2">
            <span
              class="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary"
            >
              <UIcon :name="source.icon" class="h-5 w-5" />
            </span>
            <p class="min-w-0 flex-1 text-sm text-gray-600 dark:text-gray-400">
              {{ source.label }}
            </p>
          </div>
          <p class="text-2xl font-bold text-gray-900 dark:text-white">
            {{ formatCount(source.value) }}
          </p>
        </article>
      </div>
    </section>
  </div>
</template>

<script lang="ts" setup>
import type { ActivePremiumStatistics } from "~/models/mainApplicationStatistics";

const props = defineProps<{
  data: ActivePremiumStatistics;
}>();

function formatCount(value: number) {
  return value.toLocaleString("ar-EG");
}

const sourceMetrics = computed(() => [
  {
    key: "purchase",
    label: "شراء مباشر",
    icon: "i-heroicons-credit-card",
    value: props.data.purchase,
  },
  {
    key: "promoCode",
    label: "كود خصم",
    icon: "i-heroicons-ticket",
    value: props.data.promoCode,
  },
  {
    key: "influencerCode",
    label: "كود مؤثر",
    icon: "i-heroicons-megaphone",
    value: props.data.influencerCode,
  },
  {
    key: "cardCode",
    label: "كود بطاقة",
    icon: "i-heroicons-identification",
    value: props.data.cardCode,
  },
]);
</script>
