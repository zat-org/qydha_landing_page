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
            :loading="isFetchingActiveTab"
            @click="refreshActiveTab"
          >
            تحديث
          </UButton>
        </div>
      </template>

      <ClientOnly>
        <UTabs
          v-model="activeTab"
          :items="tabItems"
          class="w-full min-w-0"
          dir="rtl"
          :unmount-on-hide="false"
          :ui="{
            trigger: 'px-2 text-xs sm:px-3 sm:text-sm',
          }"
        >
          <template #general>
            <div class="pt-4">
              <AppLoadingState
                v-if="generalPending && !generalData"
                size="lg"
                text="جاري تحميل الإحصائيات العامة"
                class="py-16"
              />

              <div
                v-else-if="generalError"
                class="flex flex-col items-center justify-center py-12"
                dir="rtl"
                role="alert"
              >
                <UIcon
                  name="i-mdi-alert-circle"
                  class="mb-4 h-16 w-16"
                  :class="isGeneralNotFound ? 'text-amber-500' : 'text-red-500'"
                />
                <p class="text-lg text-gray-700 dark:text-gray-300">
                  {{ generalErrorMessage }}
                </p>
                <UButton
                  v-if="!isGeneralNotFound"
                  class="mt-4"
                  color="primary"
                  variant="soft"
                  :loading="isFetchingGeneral"
                  @click="refreshGeneral"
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
                v-else-if="generalData"
                :class="{ 'opacity-60 transition-opacity': isFetchingGeneral }"
              >
                <TournamentGeneralStatisticsCards :data="generalData" />
              </div>
            </div>
          </template>

          <template v-if="canReadPremiumStats" #premium>
            <div class="pt-4">
              <AppLoadingState
                v-if="premiumPending && !premiumData"
                size="lg"
                text="جاري تحميل إحصائيات بريميوم النشطة"
                class="py-16"
              />

              <div
                v-else-if="premiumError"
                class="flex flex-col items-center justify-center py-12"
                dir="rtl"
                role="alert"
              >
                <UIcon
                  :name="
                    isPremiumForbidden
                      ? 'i-heroicons-lock-closed'
                      : 'i-mdi-alert-circle'
                  "
                  class="mb-4 h-16 w-16"
                  :class="isPremiumUnavailable ? 'text-amber-500' : 'text-red-500'"
                />
                <p class="max-w-md text-center text-lg text-gray-700 dark:text-gray-300">
                  {{ premiumErrorMessage }}
                </p>
                <UButton
                  v-if="!isPremiumForbidden"
                  class="mt-4"
                  color="primary"
                  variant="soft"
                  :loading="isFetchingPremium"
                  @click="refreshPremium"
                >
                  إعادة المحاولة
                </UButton>
              </div>

              <div
                v-else-if="premiumData"
                :class="{ 'opacity-60 transition-opacity': isFetchingPremium }"
              >
                <StatisticsActivePremiumCards :data="premiumData" />
              </div>
            </div>
          </template>
        </UTabs>
        <template #fallback>
          <AppLoadingState
            size="lg"
            text="جاري تحميل الإحصائيات"
            class="py-16"
          />
        </template>
      </ClientOnly>
    </UCard>
  </div>
</template>

<script lang="ts" setup>
import TournamentGeneralStatisticsCards from "~/features/tournament/detail/components/TournamentGeneralStatisticsCards.vue";
import { useTournamentGeneralStatistics } from "~/features/tournament/detail/composables/api/useTournamentGeneralStatistics";
import { useActivePremiumStatistics } from "~/composables/statistics";
import { PERMISSIONS } from "~/utils/permissions";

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

type StatisticsTab = "general" | "premium";

const route = useRoute();
const router = useRouter();
const tournamentId = computed(() => route.params.id?.toString() || "");

const { can } = usePermissions();
const canReadPremiumStats = computed(() => can(PERMISSIONS.statistics.read));

const tabItems = computed(() => {
  const items: Array<{
    label: string;
    slot: StatisticsTab;
    value: StatisticsTab;
    icon: string;
  }> = [
    {
      label: "إحصائيات عامة",
      slot: "general",
      value: "general",
      icon: "i-mdi-chart-box-outline",
    },
  ];

  if (canReadPremiumStats.value) {
    items.push({
      label: "اشتراكات بريميوم",
      slot: "premium",
      value: "premium",
      icon: "i-mdi-crown-outline",
    });
  }

  return items;
});

const activeTab = ref<StatisticsTab>("general");

watch(
  [() => route.query.tab, canReadPremiumStats],
  ([tab, allowed]) => {
    if (tab === "premium" && allowed) {
      activeTab.value = "premium";
    } else if (tab === "general" || !allowed) {
      activeTab.value = "general";
    }
  },
  { immediate: true },
);

watch(activeTab, (tab) => {
  if (route.query.tab !== tab) {
    void router.replace({ query: { ...route.query, tab } });
  }
});

const {
  data: generalData,
  pending: generalPending,
  error: generalError,
  refresh: refreshGeneral,
  isFetching: isFetchingGeneral,
} = useTournamentGeneralStatistics(tournamentId);

const premiumEnabled = computed(
  () => canReadPremiumStats.value && activeTab.value === "premium",
);

const {
  data: premiumData,
  pending: premiumPending,
  error: premiumError,
  refresh: refreshPremium,
  isFetching: isFetchingPremium,
} = useActivePremiumStatistics({ enabled: premiumEnabled });

const isFetchingActiveTab = computed(() =>
  activeTab.value === "premium"
    ? isFetchingPremium.value
    : isFetchingGeneral.value,
);

function refreshActiveTab() {
  if (activeTab.value === "premium") {
    if (premiumEnabled.value) {
      void refreshPremium();
    }
    return;
  }
  void refreshGeneral();
}

type ApiErr = {
  statusCode?: number;
  status?: number;
  data?: {
    code?: string | number;
    message?: string;
    traceId?: string;
  };
  message?: string;
} | null;

function resolveStatusCode(err: ApiErr): number | undefined {
  if (!err) return undefined;
  if (typeof err.statusCode === "number") return err.statusCode;
  if (typeof err.status === "number") return err.status;
  return undefined;
}

const isGeneralNotFound = computed(
  () => resolveStatusCode(generalError.value as ApiErr) === 404,
);

const generalErrorMessage = computed(() => {
  const err = generalError.value as ApiErr;
  if (isGeneralNotFound.value) {
    return err?.data?.message || "البطولة غير موجودة";
  }
  return (
    err?.data?.message ||
    err?.message ||
    "حدث خطأ أثناء تحميل الإحصائيات العامة"
  );
});

const PREMIUM_UNAVAILABLE_MESSAGE = "إحصائيات التطبيق غير متاحة حاليًا";

const premiumStatusCode = computed(() =>
  resolveStatusCode(premiumError.value as ApiErr),
);

const isPremiumForbidden = computed(() => premiumStatusCode.value === 403);

const isPremiumUnavailable = computed(() => {
  const err = premiumError.value as ApiErr;
  return (
    premiumStatusCode.value === 503 ||
    err?.data?.code === "StatisticsUnavailable"
  );
});

const premiumErrorMessage = computed(() => {
  const err = premiumError.value as ApiErr;
  if (premiumStatusCode.value === 401) {
    return err?.data?.message || "يلزم تسجيل الدخول لعرض إحصائيات بريميوم النشطة";
  }
  if (isPremiumForbidden.value) {
    return err?.data?.message || "ليس لديك صلاحية لعرض إحصائيات بريميوم النشطة";
  }
  if (isPremiumUnavailable.value) {
    return err?.data?.message || PREMIUM_UNAVAILABLE_MESSAGE;
  }
  return (
    err?.data?.message ||
    err?.message ||
    "حدث خطأ أثناء تحميل إحصائيات بريميوم النشطة"
  );
});
</script>
