<template>
  <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3" dir="rtl">
    <article
      v-for="metric in metrics"
      :key="metric.key"
      class="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-900"
    >
      <div class="mb-3 flex items-start gap-2">
        <span
          class="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary"
        >
          <UIcon :name="metric.icon" class="h-5 w-5" />
        </span>
        <div class="min-w-0 flex-1">
          <p class="text-sm text-gray-600 dark:text-gray-400">
            {{ metric.label }}
          </p>
          <p
            v-if="metric.hint"
            class="mt-0.5 text-xs text-gray-500 dark:text-gray-500"
          >
            {{ metric.hint }}
          </p>
        </div>
      </div>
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
    </article>
  </div>
</template>

<script lang="ts" setup>
import type { TournamentGeneralStatistics } from "~/features/tournament/models/tournament";

const props = defineProps<{
  data: TournamentGeneralStatistics;
}>();

const EMPTY_MEDIAN_LABEL = "لا توجد بيانات";

function formatCount(value: number) {
  return value.toLocaleString("ar-EG");
}

const metrics = computed(() => {
  const d = props.data;
  const median = d.medianMatchDurationMinutes;

  return [
    {
      key: "participantTeamsCount",
      label: "عدد الفرق المنشأة",
      hint: "يشمل الفرق التي انسحبت لاحقاً",
      icon: "i-mdi-account-group",
      display: formatCount(d.participantTeamsCount),
      isEmpty: false,
    },
    {
      key: "withdrawnTeamsBeforeFirstMatchCount",
      label: "منسحبون قبل أول مباراة",
      hint: undefined as string | undefined,
      icon: "i-mdi-account-remove",
      display: formatCount(d.withdrawnTeamsBeforeFirstMatchCount),
      isEmpty: false,
    },
    {
      key: "absentTeamsCount",
      label: "فرق غائبة (مستنتج)",
      hint: "مستنتج من المباريات المسجّلة بالانسحاب، وليس سجلاً مؤكداً للحضور",
      icon: "i-mdi-account-off",
      display: formatCount(d.absentTeamsCount),
      isEmpty: false,
    },
    {
      key: "medianMatchDurationMinutes",
      label: "وسيط مدة المباراة (دقيقة)",
      hint: "للمباريات المكتملة غير المسجّلة بالانسحاب",
      icon: "i-mdi-timer-outline",
      display:
        median === null ? EMPTY_MEDIAN_LABEL : formatCount(median),
      isEmpty: median === null,
    },
    {
      key: "openRefereeChatEventsCount",
      label: "مرات فتح محادثة الحكم",
      hint: "عدد مرات الفتح، وليس عدد المباريات أو المستخدمين",
      icon: "i-mdi-chat-outline",
      display: formatCount(d.openRefereeChatEventsCount),
      isEmpty: false,
    },
  ];
});
</script>
