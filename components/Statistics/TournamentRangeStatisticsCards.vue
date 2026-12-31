<template>
  <div class="space-y-6" dir="rtl">
    <article
      class="rounded-xl border border-primary/30 bg-primary/5 p-5 dark:border-primary/40 dark:bg-primary/10"
    >
      <div class="mb-3 flex items-center gap-3">
        <span
          class="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary"
        >
          <UIcon name="i-mdi-trophy-outline" class="h-6 w-6" />
        </span>
        <p class="min-w-0 flex-1 text-sm font-semibold text-gray-800 dark:text-gray-200">
          البطولات المنتهية
        </p>
      </div>
      <p class="text-3xl font-bold text-gray-900 dark:text-white">
        {{ formatCount(data.finishedTournamentsCount) }}
      </p>
    </article>

    <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <article
        v-for="metric in metrics"
        :key="metric.key"
        class="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-900"
      >
        <div class="mb-3 flex items-center gap-2">
          <span
            class="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary"
          >
            <UIcon :name="metric.icon" class="h-5 w-5" />
          </span>
          <p class="min-w-0 flex-1 text-sm text-gray-600 dark:text-gray-400">
            {{ metric.label }}
          </p>
        </div>
        <div class="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <p
            class="text-2xl font-bold"
            :class="
              metric.isEmpty
                ? 'text-gray-400 dark:text-gray-500'
                : 'text-gray-900 dark:text-white'
            "
          >
            {{ metric.display }}
          </p>
          <p
            v-if="metric.rate"
            class="text-sm text-gray-600 dark:text-gray-400"
          >
            <span class="font-semibold text-gray-900 dark:text-white">{{
              metric.rate
            }}</span>
            من المسجلين
          </p>
        </div>
      </article>
    </div>
  </div>
</template>

<script lang="ts" setup>
import type { TournamentRangeStatistics } from "~/models/mainApplicationStatistics";

const props = defineProps<{
  data: TournamentRangeStatistics;
}>();

const EMPTY_MEDIAN_LABEL = "لا توجد بيانات";

function formatCount(value: number) {
  return value.toLocaleString("ar-EG");
}

const percentFormatter = new Intl.NumberFormat("ar-EG", {
  style: "percent",
  maximumFractionDigits: 1,
});

const metrics = computed(() => {
  const d = props.data;
  const median = d.medianMatchDurationMinutes;
  const rateOfParticipants = (count: number) =>
    d.participantTeamsCount > 0
      ? percentFormatter.format(count / d.participantTeamsCount)
      : undefined;

  return [
    {
      key: "participantTeamsCount",
      label: "عدد الفرق المنشأة",
      icon: "i-mdi-account-group",
      display: formatCount(d.participantTeamsCount),
      isEmpty: false,
    },
    {
      key: "withdrawnTeamsBeforeFirstMatchCount",
      label: "منسحبون قبل أول مباراة",
      icon: "i-mdi-account-remove",
      display: formatCount(d.withdrawnTeamsBeforeFirstMatchCount),
      rate: rateOfParticipants(d.withdrawnTeamsBeforeFirstMatchCount),
      isEmpty: false,
    },
    {
      key: "absentTeamsCount",
      label: "فرق غائبة",
      icon: "i-mdi-account-off",
      display: formatCount(d.absentTeamsCount),
      rate: rateOfParticipants(d.absentTeamsCount),
      isEmpty: false,
    },
    {
      key: "medianMatchDurationMinutes",
      label: "وسيط مدة المباراة (دقيقة)",
      icon: "i-mdi-timer-outline",
      display: median === null ? EMPTY_MEDIAN_LABEL : formatCount(median),
      isEmpty: median === null,
    },
    {
      key: "openRefereeChatEventsCount",
      label: "مرات فتح محادثة الحكم",
      icon: "i-mdi-chat-outline",
      display: formatCount(d.openRefereeChatEventsCount),
      isEmpty: false,
    },
  ];
});
</script>
