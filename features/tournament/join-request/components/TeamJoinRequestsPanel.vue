<template>
  <div dir="rtl" class="flex flex-col gap-3 py-2 sm:gap-4">
    <div
      class="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-3"
    >
      <UBadge color="primary" size="lg" variant="soft" class="w-fit max-w-full">
        <span class="truncate">
          العدد: {{ participantsCount }} مشتركين · {{ totalCount }} فرق
        </span>
      </UBadge>
      <AppPagination
        v-model:page="params.pageNumber"
        :total="totalCount"
        :items-per-page="params.pageSize"
        wrapper-class="w-full sm:w-auto"
      />
    </div>

    <div
      v-if="canMutate && selectedIds.length"
      class="flex flex-col gap-2 rounded-xl border border-primary/20 bg-primary/5 p-3 sm:flex-row sm:flex-wrap sm:items-center"
    >
      <span class="text-sm font-medium">{{ selectedIds.length }} محدد</span>
      <div class="flex flex-wrap gap-2">
        <UButton
          v-if="activeTab === 'consideration'"
          size="sm"
          color="primary"
          variant="soft"
          :loading="patching"
          @click="openConsiderModal(selectedRows)"
        >
          موافقة أولية للمحدد
        </UButton>
        <UButton
          v-if="activeTab === 'consideration'"
          size="sm"
          color="info"
          variant="soft"
          :loading="patching"
          @click="run('move-to-waiting-list', selectedIds)"
        >
          نقل للانتظار
        </UButton>
        <UButton
          v-if="activeTab === 'approval'"
          size="sm"
          color="neutral"
          variant="soft"
          :loading="patching"
          @click="run('revert-consideration', selectedIds)"
        >
          تراجع عن الموافقة
        </UButton>
        <UButton
          v-if="activeTab === 'canceled'"
          size="sm"
          color="neutral"
          variant="soft"
          :loading="patching"
          @click="run('revert-cancel', selectedIds)"
        >
          إرجاع الإلغاء
        </UButton>
        <UButton
          v-if="activeTab === 'waitingList'"
          size="sm"
          color="neutral"
          variant="soft"
          :loading="patching"
          @click="run('revert-waiting-list', selectedIds)"
        >
          إرجاع من قائمة الانتظار
        </UButton>
        <UButton
          v-if="activeTab === 'consideration' || activeTab === 'approval'"
          size="sm"
          color="error"
          variant="soft"
          :loading="patching"
          @click="run('cancel', selectedIds)"
        >
          إلغاء المحدد
        </UButton>
      </div>
    </div>

    <div
      class="flex flex-col gap-3 rounded-xl border border-gray-200/80 bg-white/60 p-3 dark:border-gray-800 dark:bg-gray-900/40"
    >
      <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:items-end">
        <UFormField class="min-w-0 sm:col-span-2 lg:col-span-1" label="بحث">
          <UInput
            class="w-full"
            placeholder="اسم الفريق أو المستخدم"
            @input="debouncedSearch"
          />
        </UFormField>

        <UFormField
          v-if="activeTab === 'all'"
          class="min-w-0"
          label="الحالة"
        >
          <USelect
            v-model="statusFilter"
            class="w-full"
            :items="statusFilterOptions"
            value-key="value"
            label-key="label"
          />
        </UFormField>

        <UFormField
          v-if="activeTab === 'approval' || activeTab === 'accepted'"
          class="min-w-0"
          label="المكان"
        >
          <USelect
            v-model="assignedPlaceFilter"
            class="w-full"
            :items="assignedPlaceFilterOptions"
            value-key="value"
            label-key="label"
          />
        </UFormField>
      </div>

      <div
        v-if="showPlayedCountFilters"
        class="flex flex-wrap items-center gap-1.5"
      >
        <span class="me-1 text-xs text-gray-500 dark:text-gray-400">بطولات</span>
        <UButton
          v-for="chip in playedCountChips"
          :key="chip.id"
          size="xs"
          :color="playedCountChip === chip.id ? 'primary' : 'neutral'"
          :variant="playedCountChip === chip.id ? 'soft' : 'ghost'"
          :label="chip.label"
          @click="setPlayedCountChip(chip.id)"
        />
      </div>
    </div>

    <AppLoadingState v-if="pending" size="sm" text="" />

    <AppEmptyState
      v-else-if="!items.length"
      message="لا توجد طلبات في هذا القسم"
      compact
      class="rounded-xl border border-dashed border-gray-300 dark:border-gray-700"
    />

    <div v-else class="flex flex-col gap-2">
      <div
        class="hidden items-center gap-3 px-3 text-xs font-medium text-gray-500 dark:text-gray-400 md:grid"
        :class="headerGridClass"
      >
        <span v-if="canMutate" class="w-8" />
        <span class="w-8" />
        <span>الفريق</span>
        <span class="text-center">بطولات</span>
        <span v-if="canMutate" class="text-end">إجراءات</span>
      </div>

      <div class="flex flex-col gap-2 md:gap-0 md:divide-y md:divide-gray-200/80 md:overflow-hidden md:rounded-xl md:border md:border-gray-200/80 dark:md:divide-gray-800 dark:md:border-gray-800">
        <div
          v-for="item in items"
          :key="item.joinRequestId"
          class="rounded-xl border border-gray-200/80 bg-white/70 dark:border-gray-800 dark:bg-gray-900/30 md:rounded-none md:border-0 md:bg-transparent"
        >
          <div
            class="grid grid-cols-[auto_auto_minmax(0,1fr)] items-start gap-x-2 gap-y-3 p-3 md:items-center"
            :class="rowGridClass"
          >
            <UCheckbox
              v-if="canMutate"
              class="order-1 w-8 shrink-0 self-center"
              :model-value="selectedIds.includes(item.joinRequestId)"
              @update:model-value="
                toggleSelect(item.joinRequestId, $event === true)
              "
            />

            <UButton
              color="neutral"
              variant="ghost"
              size="xs"
              class="order-2 w-8 shrink-0 self-center"
              :icon="
                expandedIds.has(item.joinRequestId)
                  ? 'i-heroicons-chevron-down'
                  : 'i-heroicons-chevron-left'
              "
              :aria-label="
                expandedIds.has(item.joinRequestId)
                  ? 'طي التفاصيل'
                  : 'عرض التفاصيل'
              "
              @click="toggleExpand(item.joinRequestId)"
            />

            <div class="order-3 min-w-0">
              <div class="flex min-w-0 flex-wrap items-center gap-2">
                <p class="truncate font-medium text-gray-900 dark:text-white">
                  {{ item.teamName || "—" }}
                </p>
                <UBadge
                  v-if="activeTab === 'all'"
                  :color="TEAM_JOIN_STATE_COLOR[item.state]"
                  variant="soft"
                  size="xs"
                  class="shrink-0"
                >
                  {{ TEAM_JOIN_STATE_LABEL[item.state] }}
                </UBadge>
              </div>
              <p
                v-if="!expandedIds.has(item.joinRequestId)"
                class="mt-0.5 line-clamp-2 text-xs text-gray-500 dark:text-gray-400"
              >
                <span>مفضل: {{ preferredPlaceRowLabel(item) }}</span>
                <span class="mx-1 opacity-40">·</span>
                <span>معيّن: {{ assignedPlaceRowLabel(item) }}</span>
                <span class="mx-1 opacity-40">·</span>
                <span dir="ltr" class="inline-block">
                  {{ item.creatorUsername }}
                </span>
                ·
                <span dir="ltr" class="inline-block">
                  {{ item.teammateUsername }}
                </span>
              </p>
            </div>

            <div
              class="order-4 col-span-3 flex items-center justify-between gap-2 border-t border-gray-100 pt-2 dark:border-gray-800 md:col-span-1 md:justify-center md:border-0 md:pt-0"
            >
              <span class="text-xs text-gray-500 md:hidden">بطولات</span>
              <UBadge
                color="neutral"
                variant="soft"
                size="sm"
                class="tabular-nums"
                :title="playedCountTooltip(item)"
              >
                {{ teamPlayedCount(item) }}
              </UBadge>
            </div>

            <div
              v-if="canMutate"
              class="order-5 col-span-3 flex flex-wrap items-center gap-1 md:col-span-1 md:justify-end"
            >
              <UButton
                v-if="
                  activeTab === 'consideration' &&
                  item.state ===
                    TeamJoinRequestWorkflowState.WaitingOrganizerConsideration
                "
                size="xs"
                color="primary"
                variant="soft"
                class="flex-1 sm:flex-none"
                :disabled="patching"
                @click="openConsiderModal([item])"
              >
                موافقة أولية
              </UButton>
              <UDropdownMenu
                v-if="hasRowMenu(item)"
                :items="rowMenuItems(item)"
              >
                <UButton
                  size="xs"
                  color="neutral"
                  variant="ghost"
                  icon="i-heroicons-ellipsis-vertical"
                  :disabled="patching"
                  aria-label="المزيد من الإجراءات"
                />
              </UDropdownMenu>
            </div>
          </div>

          <div
            v-if="expandedIds.has(item.joinRequestId)"
            class="border-t border-gray-100 bg-gray-50/60 px-3 py-3 text-sm dark:border-gray-800 dark:bg-gray-900/30"
          >
            <dl class="grid gap-3 sm:grid-cols-2">
              <div>
                <dt class="text-xs text-gray-500">المالك</dt>
                <dd class="font-medium">
                  <span dir="ltr" class="inline-block">
                    {{ item.creatorUsername || "—" }}
                  </span>
                  <span v-if="item.creatorAge != null" class="text-gray-500">
                    ({{ item.creatorAge }})
                  </span>
                  <span class="ms-2 text-xs text-gray-500">
                    بطولات: {{ creatorPlayedCount(item) }}
                  </span>
                </dd>
              </div>
              <div>
                <dt class="text-xs text-gray-500">الزميل</dt>
                <dd class="font-medium">
                  <span dir="ltr" class="inline-block">
                    {{ item.teammateUsername || "—" }}
                  </span>
                  <span v-if="item.teammateAge != null" class="text-gray-500">
                    ({{ item.teammateAge }})
                  </span>
                  <span class="ms-2 text-xs text-gray-500">
                    بطولات: {{ teammatePlayedCount(item) }}
                  </span>
                </dd>
              </div>
              <div>
                <dt class="text-xs text-gray-500">بطولات الفريق</dt>
                <dd class="font-medium tabular-nums">
                  {{ teamPlayedCount(item) }}
                </dd>
              </div>
              <div>
                <dt class="text-xs text-gray-500">مكان مفضل</dt>
                <dd>{{ preferredPlaceRowLabel(item) }}</dd>
              </div>
              <div>
                <dt class="text-xs text-gray-500">مكان معيّن</dt>
                <dd>{{ assignedPlaceRowLabel(item) }}</dd>
              </div>
              <div v-if="activeTab === 'consideration'">
                <dt class="text-xs text-gray-500">يقبل قائمة الانتظار</dt>
                <dd>
                  {{ item.acceptsWaitingListPlacement ? "نعم" : "لا" }}
                </dd>
              </div>
              <div>
                <dt class="text-xs text-gray-500">تاريخ الطلب</dt>
                <dd>{{ formatDate(item.createdAt) }}</dd>
              </div>
              <div v-if="activeTab === 'all'">
                <dt class="text-xs text-gray-500">الحالة</dt>
                <dd>{{ TEAM_JOIN_STATE_LABEL[item.state] }}</dd>
              </div>
            </dl>
          </div>
        </div>
      </div>
    </div>

    <JoinRequestConsiderPlaceModal
      v-model:open="considerModalOpen"
      :places="allPlaces"
      :rows="considerModalRows"
      :loading="patching"
      :resolve-place-label="placeLabel"
      @confirm="onConsiderConfirm"
    />
  </div>
</template>

<script setup lang="ts">
import { useDebounceFn } from "@vueuse/core";
import { formatDate } from "~/utils/formatDate";
import {
  TeamJoinRequestWorkflowState,
  TEAM_JOIN_STATE_COLOR,
  TEAM_JOIN_STATE_LABEL,
  type GetTeamJoinRequestsParams,
  type TeamJoinRequestListItem,
  type TeamJoinRequestPatchAction,
} from "~/features/tournament/models/TournamentJoinRequest";
import {
  JOIN_REQUEST_TAB_STATES,
  selectedIdsBody,
} from "~/features/tournament/join-request/composables/joinRequestQuery.utils";
import { getJoinRequestTargetPlaces } from "~/features/tournament/join-request/composables/joinRequestPlaces.utils";
import JoinRequestConsiderPlaceModal from "~/features/tournament/join-request/components/JoinRequestConsiderPlaceModal.vue";
import { useTournamentPlacesApi } from "~/features/tournament/places/composables/useTournamentPlacesApi";
import { useTournamentPlaces } from "~/features/tournament/composables/useTournamentPlaces";
import { useSingleTournament } from "~/features/tournament/detail/composables/api/useSingleTournament";
import { useTournamentJoinRequest } from "~/features/tournament/join-request/composables/TournamentJoinRequest";

export type JoinRequestListTab =
  | "all"
  | "consideration"
  | "approval"
  | "canceled"
  | "waitingList"
  | "accepted";

const props = defineProps<{
  tournamentId: string;
  canMutate: boolean;
  activeTab: JoinRequestListTab;
}>();

const selectedIds = defineModel<string[]>("selectedIds", { default: () => [] });

const emit = defineEmits<{ mutated: [] }>();

const tourREQ = await useSingleTournament().getSingelTournament(
  props.tournamentId,
);
const placesREQ = useTournamentPlacesApi().getPlaces(props.tournamentId);
const { placeLabel } = useTournamentPlaces(() => tourREQ.data.value);

const allPlaces = computed(() => placesREQ.data.value ?? []);
const targetPlaces = computed(() => getJoinRequestTargetPlaces(allPlaces.value));

const assignedPlaceFilter = ref<string>("all");
const statusFilter = ref<string>("all");
const expandedIds = ref(new Set<string>());

type PlayedCountChipId = "all" | "new" | "few" | "many";

const playedCountChips: { id: PlayedCountChipId; label: string }[] = [
  { id: "all", label: "الكل" },
  { id: "new", label: "جدد" },
  { id: "few", label: "قليل" },
  { id: "many", label: "كثير" },
];

const playedCountChip = ref<PlayedCountChipId>("all");

const considerModalOpen = ref(false);
const considerModalRows = ref<TeamJoinRequestListItem[]>([]);

const showPlayedCountFilters = computed(
  () =>
    props.activeTab === "all" ||
    props.activeTab === "consideration" ||
    props.activeTab === "approval" ||
    props.activeTab === "waitingList",
);

const headerGridClass = computed(() =>
  props.canMutate
    ? "grid-cols-[auto_auto_minmax(0,1fr)_6.5rem_auto]"
    : "grid-cols-[auto_minmax(0,1fr)_6.5rem]",
);

const rowGridClass = computed(() =>
  props.canMutate
    ? "md:grid-cols-[auto_auto_minmax(0,1fr)_6.5rem_auto]"
    : "md:grid-cols-[auto_auto_minmax(0,1fr)_6.5rem]",
);

const assignedPlaceFilterOptions = computed(() => [
  { label: "كل الأماكن المعيّنة", value: "all" },
  ...targetPlaces.value.map((p) => ({
    label: placeLabel(p.id),
    value: p.id,
  })),
]);

const statusFilterOptions = computed(() => [
  { label: "كل الحالات", value: "all" },
  ...Object.values(TeamJoinRequestWorkflowState).map((state) => ({
    label: TEAM_JOIN_STATE_LABEL[state],
    value: state,
  })),
]);

function statesForCurrentFilters(): TeamJoinRequestWorkflowState[] | undefined {
  if (props.activeTab === "all") {
    if (statusFilter.value === "all") return undefined;
    return [statusFilter.value as TeamJoinRequestWorkflowState];
  }
  return JOIN_REQUEST_TAB_STATES[props.activeTab];
}

function setPlayedCountChip(id: PlayedCountChipId) {
  playedCountChip.value = id;
  if (id === "all") {
    params.value.minTeamPlayedTournamentsCount = null;
    params.value.maxTeamPlayedTournamentsCount = null;
  } else if (id === "new") {
    params.value.minTeamPlayedTournamentsCount = 0;
    params.value.maxTeamPlayedTournamentsCount = 0;
  } else if (id === "few") {
    params.value.minTeamPlayedTournamentsCount = 1;
    params.value.maxTeamPlayedTournamentsCount = 2;
  } else {
    params.value.minTeamPlayedTournamentsCount = 3;
    params.value.maxTeamPlayedTournamentsCount = null;
  }
  params.value.pageNumber = 1;
}

function clearPlayedCountFilter() {
  playedCountChip.value = "all";
  params.value.minTeamPlayedTournamentsCount = null;
  params.value.maxTeamPlayedTournamentsCount = null;
  params.value.pageNumber = 1;
}

function teamPlayedCount(item: TeamJoinRequestListItem): number {
  return item.teamPlayedTournamentsCount ?? 0;
}

function creatorPlayedCount(item: TeamJoinRequestListItem): number {
  return item.creatorPlayedTournamentsCount ?? 0;
}

function teammatePlayedCount(item: TeamJoinRequestListItem): number {
  return item.teammatePlayedTournamentsCount ?? 0;
}

function playedCountTooltip(item: TeamJoinRequestListItem): string {
  return `المالك: ${creatorPlayedCount(item)} · الزميل: ${teammatePlayedCount(item)}`;
}

const params = ref<GetTeamJoinRequestsParams>({
  pageNumber: 1,
  pageSize: 10,
  searchToken: null,
  getOnlyStates: statesForCurrentFilters(),
  minTeamPlayedTournamentsCount: null,
  maxTeamPlayedTournamentsCount: null,
});

watch(
  () => props.activeTab,
  (tab) => {
    statusFilter.value = "all";
    params.value.getOnlyStates = JOIN_REQUEST_TAB_STATES[tab];
    params.value.pageNumber = 1;
    params.value.useSelectedQualificationsPlaceIdFilter = undefined;
    params.value.selectedQualificationsPlaceId = undefined;
    params.value.assignedPlaceId = undefined;
    params.value.useAssignedPlaceNullFilter = false;
    clearPlayedCountFilter();
    assignedPlaceFilter.value = "all";
    selectedIds.value = [];
    expandedIds.value = new Set();
  },
);

watch(statusFilter, () => {
  if (props.activeTab !== "all") return;
  params.value.getOnlyStates = statesForCurrentFilters();
  params.value.pageNumber = 1;
});

watch(assignedPlaceFilter, () => {
  if (
    (props.activeTab === "approval" || props.activeTab === "accepted") &&
    assignedPlaceFilter.value !== "all"
  ) {
    params.value.assignedPlaceId = assignedPlaceFilter.value;
    params.value.useAssignedPlaceNullFilter = false;
  } else {
    params.value.assignedPlaceId = undefined;
    params.value.useAssignedPlaceNullFilter = false;
  }

  params.value.pageNumber = 1;
});

const debouncedSearch = useDebounceFn((value: Event) => {
  const input = value.target as HTMLInputElement;
  params.value.searchToken = input.value ? input.value : null;
  params.value.pageNumber = 1;
}, 1000);

const { getTeamJoinRequests, patchJoinRequests } = useTournamentJoinRequest();

const { data, pending, refresh } = getTeamJoinRequests(
  props.tournamentId,
  params,
  `tab-${props.activeTab}`,
);

const items = computed(() => data.value?.items ?? []);
const totalCount = computed(() => data.value?.totalCount ?? 0);
const participantsCount = computed(() => totalCount.value * 2);

const selectedRows = computed(() =>
  items.value.filter((item) => selectedIds.value.includes(item.joinRequestId)),
);

function toggleSelect(id: string, checked: boolean) {
  if (checked) {
    if (!selectedIds.value.includes(id)) {
      selectedIds.value = [...selectedIds.value, id];
    }
  } else {
    selectedIds.value = selectedIds.value.filter((x) => x !== id);
  }
}

function toggleExpand(id: string) {
  const next = new Set(expandedIds.value);
  if (next.has(id)) next.delete(id);
  else next.add(id);
  expandedIds.value = next;
}

function preferredPlaceRowLabel(item: TeamJoinRequestListItem): string {
  if (!item.selectedQualificationsPlaceId) return "بدون تفضيل مكان";
  return placeLabel(item.selectedQualificationsPlaceId);
}

function assignedPlaceRowLabel(item: TeamJoinRequestListItem): string {
  if (!item.assignedPlaceId) return "بدون مكان معيّن";
  return placeLabel(item.assignedPlaceId);
}

function openConsiderModal(rows: TeamJoinRequestListItem[]) {
  if (!rows.length) return;
  considerModalRows.value = rows;
  considerModalOpen.value = true;
}

const patching = ref(false);

async function onConsiderConfirm(placeId: string) {
  const ids = considerModalRows.value.map((r) => r.joinRequestId);
  if (!ids.length) return;
  patching.value = true;
  try {
    const ok = await patchJoinRequests(
      props.tournamentId,
      "consider",
      selectedIdsBody(ids, placeId),
    );
    if (ok) {
      considerModalOpen.value = false;
      considerModalRows.value = [];
      selectedIds.value = selectedIds.value.filter((id) => !ids.includes(id));
      emit("mutated");
    }
  } finally {
    patching.value = false;
  }
}

async function run(action: TeamJoinRequestPatchAction, ids: string[]) {
  if (!props.canMutate || !ids.length) return;
  patching.value = true;
  try {
    const ok = await patchJoinRequests(
      props.tournamentId,
      action,
      selectedIdsBody(ids, null),
    );
    if (ok) {
      selectedIds.value = selectedIds.value.filter((id) => !ids.includes(id));
      emit("mutated");
    }
  } finally {
    patching.value = false;
  }
}

function hasRowMenu(item: TeamJoinRequestListItem): boolean {
  return rowMenuItems(item).length > 0;
}

function rowMenuItems(item: TeamJoinRequestListItem) {
  const id = item.joinRequestId;
  const items: { label: string; onSelect: () => void }[] = [];

  if (
    props.activeTab === "consideration" &&
    item.acceptsWaitingListPlacement
  ) {
    items.push({
      label: "قائمة الانتظار",
      onSelect: () => void run("move-to-waiting-list", [id]),
    });
  }
  if (
    props.activeTab === "consideration" ||
    props.activeTab === "approval"
  ) {
    items.push({
      label: "إلغاء",
      onSelect: () => void run("cancel", [id]),
    });
  }
  if (props.activeTab === "approval") {
    items.push({
      label: "تراجع عن الموافقة",
      onSelect: () => void run("revert-consideration", [id]),
    });
  }
  if (props.activeTab === "canceled") {
    items.push({
      label: "إرجاع الإلغاء",
      onSelect: () => void run("revert-cancel", [id]),
    });
  }
  if (props.activeTab === "waitingList") {
    items.push({
      label: "إرجاع من قائمة الانتظار",
      onSelect: () => void run("revert-waiting-list", [id]),
    });
  }

  return [items];
}

defineExpose({ refresh, totalCount, approvalCount: totalCount });
</script>
