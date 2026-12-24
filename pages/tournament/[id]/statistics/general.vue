<template>
  <div class="mx-auto w-full max-w-[min(100%,72rem)] px-4 py-6 sm:px-6">
    <UCard
      class="shadow-lg shadow-gray-900/5 ring-1 ring-gray-200/80 dark:shadow-none dark:ring-gray-800/80"
      :ui="{
        root: 'overflow-hidden rounded-2xl',
        header:
          'border-b border-gray-200/90 dark:border-gray-800/90 bg-gray-50/40 dark:bg-gray-950/30',
      }"
    >
      <template #header>
        <div class="flex flex-wrap items-center justify-between gap-3" dir="rtl">
          <div class="flex items-center gap-3">
            <span
              class="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-primary/15 text-primary"
            >
              <UIcon name="i-mdi-chart-box-outline" class="size-6" />
            </span>
            <div>
              <h1 class="text-xl font-bold text-gray-900 dark:text-white">
                إحصائيات عامة
              </h1>
            </div>
          </div>
          <UButton
            color="neutral"
            variant="soft"
            icon="i-heroicons-arrow-path"
            :loading="isFetching"
            @click="refresh"
          >
            تحديث
          </UButton>
        </div>
      </template>

      <AppLoadingState
        v-if="pending"
        size="lg"
        text="جاري تحميل الإحصائيات العامة"
        class="py-16"
      />

      <div
        v-else-if="error"
        class="flex flex-col items-center justify-center py-12"
        dir="rtl"
        role="alert"
      >
        <UIcon
          name="i-mdi-alert-circle"
          class="mb-4 h-16 w-16"
          :class="isNotFound ? 'text-amber-500' : 'text-red-500'"
        />
        <p class="text-lg text-gray-700 dark:text-gray-300">
          {{ errorMessage }}
        </p>
        <UButton
          v-if="!isNotFound"
          class="mt-4"
          color="primary"
          variant="soft"
          :loading="isFetching"
          @click="refresh"
        >
          إعادة المحاولة
        </UButton>
        <UButton
          v-else
          class="mt-4"
          color="neutral"
          variant="soft"
          to="/tournament"
        >
          العودة للبطولات
        </UButton>
      </div>

      <div
        v-else-if="data"
        :class="{ 'opacity-60 transition-opacity': isFetching }"
      >
        <TournamentGeneralStatisticsCards :data="data" />
      </div>
    </UCard>
  </div>
</template>

<script lang="ts" setup>
import TournamentGeneralStatisticsCards from "~/features/tournament/detail/components/TournamentGeneralStatisticsCards.vue";
import { useTournamentGeneralStatistics } from "~/features/tournament/detail/composables/api/useTournamentGeneralStatistics";

definePageMeta({
  middleware: ["auth"],
});

useHead({
  title: "إحصائيات عامة",
  meta: [
    { name: "description", content: "الإحصائيات العامة للبطولة" },
    { property: "og:title", content: "قيدها |Qydha" },
  ],
});

const route = useRoute();
const tournamentId = computed(() => route.params.id?.toString() || "");

const { data, pending, error, refresh, isFetching } =
  useTournamentGeneralStatistics(tournamentId);

type ApiErr = {
  statusCode?: number;
  status?: number;
  data?: { message?: string };
  message?: string;
} | null;

function resolveStatusCode(err: ApiErr): number | undefined {
  if (!err) return undefined;
  if (typeof err.statusCode === "number") return err.statusCode;
  if (typeof err.status === "number") return err.status;
  return undefined;
}

const isNotFound = computed(
  () => resolveStatusCode(error.value as ApiErr) === 404,
);

const errorMessage = computed(() => {
  const err = error.value as ApiErr;
  if (isNotFound.value) {
    return err?.data?.message || "البطولة غير موجودة";
  }
  return (
    err?.data?.message ||
    err?.message ||
    "حدث خطأ أثناء تحميل الإحصائيات العامة"
  );
});
</script>
