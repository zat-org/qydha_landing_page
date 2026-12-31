<template>
  <div class="mx-auto w-full max-w-6xl space-y-8 p-4 sm:p-6" dir="rtl">
    <header class="flex flex-wrap items-start justify-between gap-4">
      <h1 class="text-2xl font-bold text-gray-900 dark:text-white">
        إحصائيات التطبيق
      </h1>
      <UButton
        color="primary"
        variant="soft"
        icon="i-heroicons-arrow-path"
        :loading="isActiveTabRefreshing"
        :disabled="isActiveTabRefreshDisabled"
        @click="refreshActiveTab"
      >
        تحديث
      </UButton>
    </header>

    <UTabs
      v-model="activeTab"
      :items="tabItems"
      class="w-full min-w-0"
      dir="rtl"
      :unmount-on-hide="false"
      :ui="{
        list: 'overflow-x-auto',
        trigger: 'shrink-0 px-2 text-xs sm:px-3 sm:text-sm',
      }"
    >
      <template #general>
        <div class="space-y-8 pt-6">
          <section
            class="space-y-4 rounded-xl border border-gray-200 bg-white p-4 sm:p-5 dark:border-gray-700 dark:bg-gray-900"
          >
            <div
              class="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-3"
              role="radiogroup"
              aria-label="فترة الإحصائيات"
            >
              <button
                v-for="item in presetItems"
                :key="item.value"
                type="button"
                role="radio"
                class="inline-flex items-center gap-1.5 rounded-xl border px-3 py-3 text-start transition-colors disabled:cursor-not-allowed disabled:opacity-45"
                :class="
                  selectedPreset === item.value
                    ? 'border-primary bg-primary/10 text-primary shadow-sm'
                    : 'border-gray-200 bg-gray-50 text-gray-700 hover:border-gray-300 hover:bg-white dark:border-gray-700 dark:bg-gray-950/40 dark:text-gray-200 dark:hover:border-gray-600 dark:hover:bg-gray-900'
                "
                :aria-checked="selectedPreset === item.value"
                :disabled="item.disabled"
                @click="selectPreset(item.value)"
              >
                <UIcon :name="item.icon" class="h-4 w-4 shrink-0" />
                <span class="text-sm font-semibold">{{ item.label }}</span>
              </button>
            </div>

            <AsyncDateRangePicker
              v-if="selectedPreset === 'custom'"
              v-model="customRangeModel"
              placement="bottom"
              :columns="rangePickerColumns"
              :min-date="coverageStartDate"
              :max-date="yesterdayDate"
              placeholder="اضغط لاختيار من — إلى"
            />
          </section>

          <AppLoadingState
            v-if="rangeEnabled && rangePending && !rangeData"
            size="lg"
            text="جاري تحميل الإحصائيات"
            role="status"
          />

          <div
            v-else-if="rangeEnabled && rangeError"
            class="flex flex-col items-center justify-center py-16"
            role="alert"
          >
            <UIcon
              :name="
                isPendingStatisticsError
                  ? 'i-heroicons-clock'
                  : 'i-heroicons-exclamation-circle'
              "
              class="mb-4 h-16 w-16"
              :class="
                isPendingStatisticsError
                  ? 'text-amber-500'
                  : 'text-red-500'
              "
            />
            <p class="max-w-md text-center text-lg text-gray-600 dark:text-gray-400">
              {{ rangeErrorMessage }}
            </p>
            <UButton
              class="mt-4"
              color="primary"
              variant="soft"
              :loading="isFetching"
              @click="refreshRange"
            >
              {{ isPendingStatisticsError ? "تحديث بعد اكتمال الحساب" : "إعادة المحاولة" }}
            </UButton>
          </div>

          <p
            v-else-if="selectedPreset === 'custom' && !rangeEnabled"
            class="rounded-lg border border-dashed border-gray-300 px-4 py-8 text-center text-sm text-gray-500 dark:border-gray-600 dark:text-gray-400"
          >
            اختر تاريخ البداية والنهاية لعرض الإحصائيات.
          </p>

          <div
            v-else-if="rangeData"
            class="space-y-8"
            :class="{ 'opacity-60 transition-opacity': isFetching }"
          >
            <p
              class="rounded-lg border border-gray-200 bg-white px-4 py-3 text-sm text-gray-600 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300"
            >
              <span class="font-medium text-gray-900 dark:text-white">الفترة المعروضة:</span>
              {{ resolvedRangeLabel }}
            </p>

            <section class="space-y-3">
              <div class="flex items-center gap-2">
                <UIcon name="i-heroicons-users" class="h-5 w-5 text-primary" />
                <h2 class="text-lg font-semibold text-gray-900 dark:text-white">
                  المستخدمون والنشاط
                </h2>
              </div>
              <div
                class="grid grid-cols-1 gap-4"
                :class="
                  rangeUserMetrics.length > 2
                    ? 'sm:grid-cols-3'
                    : 'sm:grid-cols-2'
                "
              >
                <article
                  v-for="metric in rangeUserMetrics"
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
              <div class="flex flex-wrap items-center gap-2">
                <UIcon
                  name="i-heroicons-arrow-down-tray"
                  class="h-5 w-5 text-primary"
                />
                <h2 class="text-lg font-semibold text-gray-900 dark:text-white">
                  التحميلات
                </h2>
              </div>
              <div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <article
                  v-for="metric in rangeDownloadMetrics"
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

            <StatisticsGamesSection
              :baloot-metrics="rangeBalootMetrics"
              :hand-metrics="rangeHandMetrics"
              :total-game-metrics="rangeTotalGameMetrics"
            />
          </div>
        </div>
      </template>

      <template #financial>
        <div class="space-y-8 pt-6">
          <section
            class="space-y-4 rounded-xl border border-gray-200 bg-white p-4 sm:p-5 dark:border-gray-700 dark:bg-gray-900"
          >
            <div
              class="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-3"
              role="radiogroup"
              aria-label="فترة الإحصائيات"
            >
              <button
                v-for="item in presetItems"
                :key="item.value"
                type="button"
                role="radio"
                class="inline-flex items-center gap-1.5 rounded-xl border px-3 py-3 text-start transition-colors disabled:cursor-not-allowed disabled:opacity-45"
                :class="
                  selectedPreset === item.value
                    ? 'border-primary bg-primary/10 text-primary shadow-sm'
                    : 'border-gray-200 bg-gray-50 text-gray-700 hover:border-gray-300 hover:bg-white dark:border-gray-700 dark:bg-gray-950/40 dark:text-gray-200 dark:hover:border-gray-600 dark:hover:bg-gray-900'
                "
                :aria-checked="selectedPreset === item.value"
                :disabled="item.disabled"
                @click="selectPreset(item.value)"
              >
                <UIcon :name="item.icon" class="h-4 w-4 shrink-0" />
                <span class="text-sm font-semibold">{{ item.label }}</span>
              </button>
            </div>

            <AsyncDateRangePicker
              v-if="selectedPreset === 'custom'"
              v-model="customRangeModel"
              placement="bottom"
              :columns="rangePickerColumns"
              :min-date="coverageStartDate"
              :max-date="yesterdayDate"
              placeholder="اضغط لاختيار من — إلى"
            />
          </section>

          <AppLoadingState
            v-if="financialEnabled && financialPending && !financialData"
            size="lg"
            text="جاري تحميل الإحصائيات المالية"
            role="status"
          />

          <div
            v-else-if="financialEnabled && financialError"
            class="flex flex-col items-center justify-center py-16"
            role="alert"
          >
            <UIcon
              :name="
                isFinancialForbidden
                  ? 'i-heroicons-lock-closed'
                  : isFinancialPendingError
                    ? 'i-heroicons-clock'
                    : 'i-heroicons-exclamation-circle'
              "
              class="mb-4 h-16 w-16"
              :class="
                isFinancialPendingError || isFinancialUnavailable
                  ? 'text-amber-500'
                  : 'text-red-500'
              "
            />
            <p class="max-w-md text-center text-lg text-gray-600 dark:text-gray-400">
              {{ financialErrorMessage }}
            </p>
            <UButton
              v-if="!isFinancialForbidden"
              class="mt-4"
              color="primary"
              variant="soft"
              :loading="isFetchingFinancial"
              @click="refreshFinancial"
            >
              {{
                isFinancialPendingError
                  ? "تحديث بعد اكتمال الحساب"
                  : "إعادة المحاولة"
              }}
            </UButton>
          </div>

          <p
            v-else-if="selectedPreset === 'custom' && !rangeEnabled"
            class="rounded-lg border border-dashed border-gray-300 px-4 py-8 text-center text-sm text-gray-500 dark:border-gray-600 dark:text-gray-400"
          >
            اختر تاريخ البداية والنهاية لعرض الإحصائيات.
          </p>

          <div
            v-else-if="financialData"
            class="space-y-6"
            :class="{ 'opacity-60 transition-opacity': isFetchingFinancial }"
          >
            <p
              class="rounded-lg border border-gray-200 bg-white px-4 py-3 text-sm text-gray-600 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300"
            >
              <span class="font-medium text-gray-900 dark:text-white">الفترة المعروضة:</span>
              {{ financialRangeLabel }}
            </p>
            <StatisticsActivePremiumCards :data="financialData" />
          </div>
        </div>
      </template>

      <template #tournaments>
        <StatisticsTournamentStatisticsTab
          ref="tournamentsTabRef"
          :active="activeTab === 'tournaments'"
        />
      </template>

      <template #users>
        <div class="pt-6">
          <AppLoadingState
            v-if="usersEnabled && usersPending && !usersData"
            size="lg"
            text="جاري تحميل إحصائيات المستخدمين"
            role="status"
          />

          <div
            v-else-if="usersEnabled && usersError"
            class="flex flex-col items-center justify-center py-16"
            role="alert"
          >
            <UIcon
              :name="
                isUsersForbidden
                  ? 'i-heroicons-lock-closed'
                  : 'i-heroicons-exclamation-circle'
              "
              class="mb-4 h-16 w-16"
              :class="isUsersUnavailable ? 'text-amber-500' : 'text-red-500'"
            />
            <p class="max-w-md text-center text-lg text-gray-600 dark:text-gray-400">
              {{ usersErrorMessage }}
            </p>
            <UButton
              v-if="!isUsersForbidden"
              class="mt-4"
              color="primary"
              variant="soft"
              :loading="isFetchingUsers"
              @click="refreshUsers"
            >
              إعادة المحاولة
            </UButton>
          </div>

          <div
            v-else-if="usersData"
            :class="{ 'opacity-60 transition-opacity': isFetchingUsers }"
          >
            <StatisticsUserStatisticsCards :data="usersData" />
          </div>
        </div>
      </template>

      <template
        v-for="emptyTab in emptyTabs"
        :key="emptyTab.value"
        #[emptyTab.slot]
      >
        <div
          class="flex flex-col items-center justify-center rounded-xl border border-dashed border-gray-300 px-4 py-16 text-center dark:border-gray-700"
        >
          <UIcon
            :name="emptyTab.icon"
            class="mb-3 h-12 w-12 text-gray-400 dark:text-gray-500"
          />
          <p class="text-base font-medium text-gray-600 dark:text-gray-400">
            لا توجد إحصائيات متاحة حاليًا
          </p>
        </div>
      </template>
    </UTabs>
  </div>
</template>

<script lang="ts" setup>
import type {
  DailyStatisticsParams,
  StatisticsRangePreset,
} from "~/models/mainApplicationStatistics";
import { STATISTICS_COVERAGE_START } from "~/models/mainApplicationStatistics";
import {
  useDailyStatistics,
  useFinancialStatistics,
  useUserStatistics,
} from "~/composables/statistics";
import {
  addCalendarDays,
  clampYmd,
  formatYmdDisplay,
  isReportingJanuaryFirst,
  localDateToYmd,
  yesterdayReportingYmd,
  ymdToLocalDate,
} from "~/utils/statisticsDates";

type DateRangeModel = {
  start: Date;
  end: Date;
} | null;

const UNAVAILABLE_MESSAGE = "إحصائيات التطبيق غير متاحة حاليًا";
const NOT_FOUND_MESSAGE = "لا توجد إحصائيات لهذه الفترة";
const PENDING_MESSAGE =
  "إحصائيات هذه الفترة لم تُحسب بعد. حدّث الصفحة بعد اكتمال التحديث اليومي.";
const GENERIC_ERROR_MESSAGE = "حدث خطأ أثناء تحميل الإحصائيات";

type Metric = {
  key: string;
  label: string;
  value: number;
  icon: string;
};

type NamedPreset = Exclude<StatisticsRangePreset, "custom">;

type PresetItem = {
  value: StatisticsRangePreset;
  label: string;
  icon: string;
  disabled?: boolean;
};

const selectedPreset = ref<StatisticsRangePreset>("last30Days");
const customFromYmd = ref("");
const customToYmd = ref("");

type StatisticsTab =
  | "general"
  | "financial"
  | "tournaments"
  | "games"
  | "users"
  | "notifications";

const route = useRoute();
const router = useRouter();

const emptyTabs = [
  {
    label: "ألعاب",
    slot: "games",
    value: "games",
    icon: "i-heroicons-puzzle-piece",
  },
  {
    label: "إشعارات",
    slot: "notifications",
    value: "notifications",
    icon: "i-heroicons-bell",
  },
] as const;

const tabItems = [
  {
    label: "نظرة عامة",
    slot: "general",
    value: "general",
    icon: "i-mdi-chart-box-outline",
  },
  {
    label: "إحصائيات مالية",
    slot: "financial",
    value: "financial",
    icon: "i-mdi-crown-outline",
  },
  {
    label: "بطولات",
    slot: "tournaments",
    value: "tournaments",
    icon: "i-mdi-trophy-outline",
  },
  {
    label: "ألعاب",
    slot: "games",
    value: "games",
    icon: "i-heroicons-puzzle-piece",
  },
  {
    label: "مستخدمين",
    slot: "users",
    value: "users",
    icon: "i-heroicons-users",
  },
  {
    label: "إشعارات",
    slot: "notifications",
    value: "notifications",
    icon: "i-heroicons-bell",
  },
] as const;

const validTabs = new Set<StatisticsTab>(tabItems.map((t) => t.value));

const activeTab = ref<StatisticsTab>("general");

type TournamentStatisticsTabExpose = {
  refresh: () => unknown;
  isRefreshing: boolean;
  refreshDisabled: boolean;
};

const tournamentsTabRef = ref<TournamentStatisticsTabExpose | null>(null);

watch(
  () => route.query.tab,
  (tab) => {
    if (tab === "premium") {
      activeTab.value = "financial";
    } else if (typeof tab === "string" && validTabs.has(tab as StatisticsTab)) {
      activeTab.value = tab as StatisticsTab;
    }
  },
  { immediate: true },
);

watch(activeTab, (tab) => {
  if (route.query.tab !== tab) {
    void router.replace({ query: { ...route.query, tab } });
  }
});

const yesterdayYmd = yesterdayReportingYmd();
const coverageStartDate = ymdToLocalDate(STATISTICS_COVERAGE_START);
const yesterdayDate = ymdToLocalDate(yesterdayYmd);

const rangePickerColumns = ref(2);

function syncRangePickerColumns() {
  if (!import.meta.client) return;
  rangePickerColumns.value = window.innerWidth < 640 ? 1 : 2;
}

onMounted(() => {
  syncRangePickerColumns();
  window.addEventListener("resize", syncRangePickerColumns);
});

onBeforeUnmount(() => {
  if (!import.meta.client) return;
  window.removeEventListener("resize", syncRangePickerColumns);
});

const customRangeModel = computed<DateRangeModel>({
  get: () => {
    if (!customFromYmd.value || !customToYmd.value) return null;
    return {
      start: ymdToLocalDate(customFromYmd.value),
      end: ymdToLocalDate(customToYmd.value),
    };
  },
  set: (value) => {
    if (!value?.start || !value?.end) {
      customFromYmd.value = "";
      customToYmd.value = "";
      return;
    }
    const from = clampYmd(
      localDateToYmd(value.start),
      STATISTICS_COVERAGE_START,
      yesterdayYmd,
    );
    const to = clampYmd(
      localDateToYmd(value.end),
      STATISTICS_COVERAGE_START,
      yesterdayYmd,
    );
    customFromYmd.value = from <= to ? from : to;
    customToYmd.value = from <= to ? to : from;
  },
});

const presetItems = computed<PresetItem[]>(() => [
  {
    value: "yesterday",
    label: "أمس",
    icon: "i-heroicons-sun",
  },
  {
    value: "last7Days",
    label: "آخر 7 أيام",
    icon: "i-heroicons-calendar",
  },
  {
    value: "last30Days",
    label: "آخر 30 يوماً",
    icon: "i-heroicons-calendar-days",
  },
  {
    value: "yearToDate",
    label: "منذ بداية السنة",
    icon: "i-heroicons-chart-bar",
    disabled: isReportingJanuaryFirst(),
  },
  {
    value: "lifeTime",
    label: "منذ الإطلاق",
    icon: "i-heroicons-globe-alt",
  },
  {
    value: "custom",
    label: "مخصص",
    icon: "i-heroicons-adjustments-horizontal",
  },
]);

function selectPreset(value: StatisticsRangePreset) {
  if (value === "yearToDate" && isReportingJanuaryFirst()) return;
  selectedPreset.value = value;
  if (value === "custom" && !customFromYmd.value && !customToYmd.value) {
    customToYmd.value = yesterdayYmd;
    customFromYmd.value = clampYmd(
      addCalendarDays(yesterdayYmd, -29),
      STATISTICS_COVERAGE_START,
      yesterdayYmd,
    );
  }
}

const rangeParams = computed<DailyStatisticsParams | null>(() => {
  if (selectedPreset.value === "custom") {
    const from = customFromYmd.value;
    const to = customToYmd.value;
    if (!from || !to) return null;
    return { from, to };
  }
  return { preset: selectedPreset.value as NamedPreset };
});

const rangeEnabled = computed(() => rangeParams.value !== null);

const {
  data: rangeData,
  pending: rangePending,
  error: rangeError,
  refresh: refreshRange,
  isFetching,
} = await useDailyStatistics(
  () =>
    rangeParams.value ?? {
      preset: "last30Days",
    },
  { enabled: rangeEnabled },
);

const financialEnabled = computed(
  () => activeTab.value === "financial" && rangeEnabled.value,
);

const {
  data: financialData,
  pending: financialPending,
  error: financialError,
  refresh: refreshFinancial,
  isFetching: isFetchingFinancial,
} = useFinancialStatistics(
  () =>
    rangeParams.value ?? {
      preset: "last30Days",
    },
  { enabled: financialEnabled },
);

const usersEnabled = computed(() => activeTab.value === "users");

const {
  data: usersData,
  pending: usersPending,
  error: usersError,
  refresh: refreshUsers,
  isFetching: isFetchingUsers,
} = useUserStatistics({ enabled: usersEnabled });

const isActiveTabRefreshing = computed(() => {
  if (activeTab.value === "financial") {
    return financialPending.value || isFetchingFinancial.value;
  }
  if (activeTab.value === "general") {
    return rangePending.value || isFetching.value;
  }
  if (activeTab.value === "users") {
    return usersPending.value || isFetchingUsers.value;
  }
  if (activeTab.value === "tournaments") {
    return tournamentsTabRef.value?.isRefreshing ?? false;
  }
  return false;
});

const isActiveTabRefreshDisabled = computed(() => {
  if (activeTab.value === "general" || activeTab.value === "financial") {
    return !rangeEnabled.value;
  }
  if (activeTab.value === "users") return false;
  if (activeTab.value === "tournaments") {
    return tournamentsTabRef.value?.refreshDisabled ?? false;
  }
  return true;
});

function refreshActiveTab() {
  if (activeTab.value === "financial") {
    void refreshFinancial();
    return;
  }
  if (activeTab.value === "general") {
    void refreshRange();
    return;
  }
  if (activeTab.value === "users") {
    void refreshUsers();
    return;
  }
  if (activeTab.value === "tournaments") {
    void tournamentsTabRef.value?.refresh();
  }
}

function formatCount(value: number) {
  return value.toLocaleString("ar-EG");
}

type ApiErr = {
  statusCode?: number;
  data?: {
    code?: string | number;
    message?: string;
    errors?: Record<string, string[] | string>;
  };
  message?: string;
} | null;

function errorCode(err: ApiErr) {
  return err?.data?.code;
}

function isPendingStatisticsErrorCode(err: ApiErr) {
  if (!err) return false;
  const code = errorCode(err);
  return code === "StatisticsPending" || code === 4043 || code === "4043";
}

function isNotFoundError(err: ApiErr) {
  if (!err) return false;
  const code = errorCode(err);
  return code === "StatisticsNotFound" || code === 4042 || code === "4042";
}

function isUnavailableError(err: ApiErr) {
  if (!err) return false;
  const code = errorCode(err);
  return (
    err.statusCode === 503 ||
    code === "StatisticsUnavailable" ||
    code === 5001 ||
    code === "5001"
  );
}

function formatValidationErrors(err: ApiErr) {
  const errors = err?.data?.errors;
  if (!errors || typeof errors !== "object") return null;
  const parts: string[] = [];
  for (const value of Object.values(errors)) {
    if (Array.isArray(value)) parts.push(...value.map(String));
    else if (value) parts.push(String(value));
  }
  return parts.length ? parts.join(" · ") : null;
}

function resolveErrorMessage(err: ApiErr) {
  if (!err) return GENERIC_ERROR_MESSAGE;
  if (isPendingStatisticsErrorCode(err)) {
    return err.data?.message || err.message || PENDING_MESSAGE;
  }
  if (isNotFoundError(err)) {
    return err.data?.message || err.message || NOT_FOUND_MESSAGE;
  }
  if (isUnavailableError(err)) {
    return err.data?.message || err.message || UNAVAILABLE_MESSAGE;
  }
  if (
    err.statusCode === 400 ||
    errorCode(err) === 4001 ||
    errorCode(err) === "4001" ||
    errorCode(err) === "InvalidBodyInput"
  ) {
    return (
      formatValidationErrors(err) ||
      err.data?.message ||
      err.message ||
      GENERIC_ERROR_MESSAGE
    );
  }
  // Generic 404 without a known statistics code
  if (err.statusCode === 404) {
    return err.data?.message || err.message || NOT_FOUND_MESSAGE;
  }
  return err.data?.message || err.message || GENERIC_ERROR_MESSAGE;
}

const rangeErrorMessage = computed(() =>
  resolveErrorMessage(rangeError.value as ApiErr),
);

const isPendingStatisticsError = computed(() =>
  isPendingStatisticsErrorCode(rangeError.value as ApiErr),
);

function resolveStatusCode(err: ApiErr): number | undefined {
  if (!err) return undefined;
  if (typeof err.statusCode === "number") return err.statusCode;
  return undefined;
}

const financialStatusCode = computed(() =>
  resolveStatusCode(financialError.value as ApiErr),
);

const isFinancialForbidden = computed(() => financialStatusCode.value === 403);

const isFinancialUnavailable = computed(() =>
  isUnavailableError(financialError.value as ApiErr),
);

const isFinancialPendingError = computed(() =>
  isPendingStatisticsErrorCode(financialError.value as ApiErr),
);

const financialErrorMessage = computed(() => {
  const err = financialError.value as ApiErr;
  if (financialStatusCode.value === 401) {
    return err?.data?.message || "يلزم تسجيل الدخول لعرض الإحصائيات المالية";
  }
  if (isFinancialForbidden.value) {
    return err?.data?.message || "ليس لديك صلاحية لعرض الإحصائيات المالية";
  }
  return resolveErrorMessage(err) || "حدث خطأ أثناء تحميل الإحصائيات المالية";
});

const usersStatusCode = computed(() =>
  resolveStatusCode(usersError.value as ApiErr),
);

const isUsersForbidden = computed(() => usersStatusCode.value === 403);

const isUsersUnavailable = computed(() =>
  isUnavailableError(usersError.value as ApiErr),
);

const usersErrorMessage = computed(() => {
  const err = usersError.value as ApiErr;
  if (usersStatusCode.value === 401) {
    return err?.data?.message || "يلزم تسجيل الدخول لعرض إحصائيات المستخدمين";
  }
  if (isUsersForbidden.value) {
    return err?.data?.message || "ليس لديك صلاحية لعرض إحصائيات المستخدمين";
  }
  if (isUsersUnavailable.value) {
    return err?.data?.message || UNAVAILABLE_MESSAGE;
  }
  return (
    err?.data?.message ||
    err?.message ||
    "حدث خطأ أثناء تحميل إحصائيات المستخدمين"
  );
});

function formatRangeLabel(from: string, to: string) {
  if (from === to) return formatYmdDisplay(from);
  return `من ${formatYmdDisplay(from)} إلى ${formatYmdDisplay(to)}`;
}

const resolvedRangeLabel = computed(() => {
  const data = rangeData.value;
  if (!data?.from || !data?.to) return "";
  return formatRangeLabel(data.from, data.to);
});

const selectedPresetLabel = computed(() => {
  const match = presetItems.value.find((item) => item.value === selectedPreset.value);
  return match?.label ?? "";
});

const financialRangeLabel = computed(() => {
  if (resolvedRangeLabel.value) return resolvedRangeLabel.value;
  if (selectedPreset.value === "custom" && customFromYmd.value && customToYmd.value) {
    return formatRangeLabel(customFromYmd.value, customToYmd.value);
  }
  return selectedPresetLabel.value;
});

function metricsFrom<T extends Record<string, unknown>>(
  stats: T,
  entries: Array<{
    key: keyof T & string;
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

const rangeUserMetrics = computed(() => {
  const stats = rangeData.value;
  if (!stats) return [];

  const metrics = metricsFrom(stats, [
    {
      key: "registeredUsers",
      label: "عدد المسجلين",
      icon: "i-heroicons-user-plus",
    },
    {
      key: "uniqueActiveUsers",
      label: "المستخدمين النشطين للفترة",
      icon: "i-heroicons-user-group",
    },
  ]);

  // Older API deployments omit this field; only a real count is shown.
  const { merchScreenVisits } = stats;
  if (
    typeof merchScreenVisits === "number" &&
    Number.isFinite(merchScreenVisits)
  ) {
    metrics.push({
      key: "merchScreenVisits",
      label: "زيارات المتجر",
      icon: "i-heroicons-shopping-bag",
      value: merchScreenVisits,
    });
  }

  return metrics;
});

const rangeDownloadMetrics = computed(() =>
  rangeData.value
    ? metricsFrom(rangeData.value, [
        {
          key: "iosDownloads",
          label: "تنزيلات iOS",
          icon: "i-heroicons-device-phone-mobile",
        },
        {
          key: "androidDownloads",
          label: "تنزيلات Android",
          icon: "i-heroicons-device-tablet",
        },
        {
          key: "totalDownloads",
          label: "إجمالي التنزيلات",
          icon: "i-heroicons-arrow-down-tray",
        },
      ])
    : [],
);

const rangeBalootMetrics = computed(() =>
  rangeData.value
    ? metricsFrom(rangeData.value, [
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

const rangeHandMetrics = computed(() =>
  rangeData.value
    ? metricsFrom(rangeData.value, [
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

const rangeTotalGameMetrics = computed(() =>
  rangeData.value
    ? metricsFrom(rangeData.value, [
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
</script>
