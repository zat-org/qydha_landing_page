<template>
  <div class="space-y-8 pt-6">
    <section
      class="space-y-4 rounded-xl border border-gray-200 bg-white p-4 sm:p-5 dark:border-gray-700 dark:bg-gray-900"
    >
      <div
        class="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-3"
        role="radiogroup"
        aria-label="فترة إحصائيات البطولات"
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

      <p class="text-sm text-gray-600 dark:text-gray-400">
        تُحتسب البطولات حسب تاريخ الانتهاء المجدول بتوقيت السعودية. آخر يوم يمكن اختياره هو أمس.
      </p>

      <AsyncDateRangePicker
        v-if="selectedPreset === 'custom'"
        v-model="customRangeModel"
        placement="bottom"
        :columns="rangePickerColumns"
        :max-date="yesterdayDate"
        placeholder="اضغط لاختيار من — إلى"
      />
    </section>

    <AppLoadingState
      v-if="rangeEnabled && rangePending && !rangeData"
      size="lg"
      text="جاري تحميل إحصائيات البطولات"
      role="status"
    />

    <div
      v-else-if="rangeEnabled && rangeError"
      class="flex flex-col items-center justify-center py-16"
      role="alert"
    >
      <UIcon
        :name="
          isForbidden
            ? 'i-heroicons-lock-closed'
            : isUnavailable
              ? 'i-heroicons-clock'
              : 'i-heroicons-exclamation-circle'
        "
        class="mb-4 h-16 w-16"
        :class="isUnavailable ? 'text-amber-500' : 'text-red-500'"
      />
      <p class="max-w-md text-center text-lg text-gray-600 dark:text-gray-400">
        {{ rangeErrorMessage }}
      </p>
      <UButton
        v-if="!isForbidden"
        class="mt-4"
        color="primary"
        variant="soft"
        :loading="isFetching"
        @click="refreshRange"
      >
        إعادة المحاولة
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
      class="space-y-6"
      :class="{ 'opacity-60 transition-opacity': isFetching }"
    >
      <p
        class="rounded-lg border border-gray-200 bg-white px-4 py-3 text-sm text-gray-600 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300"
      >
        <span class="font-medium text-gray-900 dark:text-white">الفترة المعروضة:</span>
        {{ resolvedRangeLabel }}
        <span class="mt-1 block text-sm text-gray-500 dark:text-gray-400">
          حسب تاريخ الانتهاء المجدول للبطولات بتوقيت السعودية
          <template v-if="resolvedPresetLabel">
            · {{ resolvedPresetLabel }}
          </template>
        </span>
      </p>
      <StatisticsTournamentRangeStatisticsCards :data="rangeData" />
    </div>
  </div>
</template>

<script lang="ts" setup>
import type {
  StatisticsRangePreset,
  TournamentRangeStatisticsParams,
} from "~/models/mainApplicationStatistics";
import { useTournamentRangeStatistics } from "~/composables/statistics";
import {
  addCalendarDays,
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
const GENERIC_ERROR_MESSAGE = "حدث خطأ أثناء تحميل إحصائيات البطولات";

type NamedPreset = Exclude<StatisticsRangePreset, "custom">;

type PresetItem = {
  value: StatisticsRangePreset;
  label: string;
  icon: string;
  disabled?: boolean;
};

const props = defineProps<{
  active: boolean;
}>();

const selectedPreset = ref<StatisticsRangePreset>("last30Days");
const customFromYmd = ref("");
const customToYmd = ref("");

const yesterdayYmd = yesterdayReportingYmd();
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

function clampToYesterday(ymd: string) {
  return ymd > yesterdayYmd ? yesterdayYmd : ymd;
}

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
    const from = clampToYesterday(localDateToYmd(value.start));
    const to = clampToYesterday(localDateToYmd(value.end));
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
    customFromYmd.value = addCalendarDays(yesterdayYmd, -29);
  }
}

const rangeParams = computed<TournamentRangeStatisticsParams | null>(() => {
  if (selectedPreset.value === "custom") {
    const from = customFromYmd.value;
    const to = customToYmd.value;
    if (!from || !to) return null;
    return { from, to };
  }
  return { preset: selectedPreset.value as NamedPreset };
});

const rangeEnabled = computed(() => rangeParams.value !== null);

const queryEnabled = computed(
  () => props.active && rangeEnabled.value,
);

const {
  data: rangeData,
  pending: rangePending,
  error: rangeError,
  refresh: refreshRange,
  isFetching,
} = useTournamentRangeStatistics(
  () =>
    rangeParams.value ?? {
      preset: "last30Days",
    },
  { enabled: queryEnabled },
);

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

function resolveStatusCode(err: ApiErr): number | undefined {
  if (!err) return undefined;
  if (typeof err.statusCode === "number") return err.statusCode;
  return undefined;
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

const statusCode = computed(() =>
  resolveStatusCode(rangeError.value as ApiErr),
);

const isForbidden = computed(() => statusCode.value === 403);

const isUnavailable = computed(() =>
  isUnavailableError(rangeError.value as ApiErr),
);

const rangeErrorMessage = computed(() => {
  const err = rangeError.value as ApiErr;
  if (statusCode.value === 401) {
    return err?.data?.message || "يلزم تسجيل الدخول لعرض إحصائيات البطولات";
  }
  if (isForbidden.value) {
    return err?.data?.message || "ليس لديك صلاحية لعرض إحصائيات البطولات";
  }
  if (isUnavailable.value) {
    return err?.data?.message || err?.message || UNAVAILABLE_MESSAGE;
  }
  if (
    err?.statusCode === 400 ||
    errorCode(err) === 4001 ||
    errorCode(err) === "4001" ||
    errorCode(err) === "InvalidBodyInput"
  ) {
    return (
      formatValidationErrors(err) ||
      err?.data?.message ||
      err?.message ||
      GENERIC_ERROR_MESSAGE
    );
  }
  return err?.data?.message || err?.message || GENERIC_ERROR_MESSAGE;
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

const resolvedPresetLabel = computed(() => {
  const preset = rangeData.value?.preset;
  if (!preset) return "";
  const match = presetItems.value.find((item) => item.value === preset);
  return match?.label ?? "";
});

const isRefreshing = computed(
  () => rangePending.value || isFetching.value,
);

const refreshDisabled = computed(() => !rangeEnabled.value);

defineExpose({
  refresh: () => refreshRange(),
  isRefreshing,
  refreshDisabled,
});
</script>
