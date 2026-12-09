<template>
  <AppLoadingState v-if="!tour" size="lg" />
  <AppListCard v-else :ui="{ body: 'grow flex flex-col justify-between' }">
    <template #header>
      <AppPageHeader :back-to="`/tournament/${tour_id}`">
        <template #title>
          <h1 class="text-2xl font-bold">
            {{ tour.title }}
            /
            <span class="text-gray-500">الفرق</span>
            ({{ teamsNumber }})
          </h1>
        </template>
        <template #actions>
          <AppAddButton
            v-if="canManageTeams"
            label="إضافة فريق"
            @click="openDrawer('add')"
          />
        </template>
        <template #filters>
          <div class="flex w-full flex-nowrap items-center gap-3">
            <AppSearchInput
              v-model="searchInput"
              class="min-w-48 flex-1"
              placeholder="اسم الفريق أو اللاعب"
              :loading="getTeamsREQ.pending.value"
            />
            <AppSelectFilter
              v-model="stageFilter"
              class="w-40 shrink-0"
              :items="[...stageFilterOptions]"
            />
            <AppSelectFilter
              v-model="stateFilter"
              class="w-40 shrink-0"
              :items="[...stateFilterOptions]"
            />
          </div>
        </template>
      </AppPageHeader>
    </template>

    <UTable
      v-model:expanded="expandedRows"
      :data="teams"
      :columns="columns"
      :key="tablekey"
      :get-row-can-expand="() => true"
      :ui="{
        tr: 'cursor-pointer',
        td: 'align-middle',
      }"
      @select="onTeamRowSelect"
    >
      <template #expand-cell="{ row }">
        <UButton
          variant="ghost"
          color="neutral"
          size="sm"
          square
          :aria-expanded="row.getIsExpanded()"
          :aria-label="row.getIsExpanded() ? 'طي اللاعبين' : 'عرض اللاعبين'"
          :icon="row.getIsExpanded() ? 'i-mdi-chevron-up' : 'i-mdi-chevron-down'"
          class="rounded-lg"
          @click.stop="toggleTeamExpand(row)"
        />
      </template>

      <template #playersCount-cell="{ row }">
        <UBadge color="primary" variant="soft" size="sm" class="rounded-full font-medium">
          {{ row.original.players?.length ?? 0 }} لاعب
        </UBadge>
      </template>

      <template #stageEntries-cell="{ row }">
        <div class="flex flex-wrap gap-1">
          <template
            v-if="
              row.original.stageEntries && row.original.stageEntries.length > 0
            "
          >
            <UBadge
              v-for="(entry, idx) in row.original.stageEntries"
              :key="idx"
              :color="entry.stageType === 'Final' ? 'primary' : 'neutral'"
              variant="subtle"
              size="xs"
            >
              {{ entry.stageType === "Final" ? "نهائي" : "تصفيات" }}
              <span v-if="entry.entryType === 'Qualified'" class="text-[10px] text-primary-600 font-bold me-1">
                (متأهل)
              </span>
              <span v-else class="text-[10px] text-gray-500 me-1">
                (مباشر)
              </span>
              <span v-if="entry.placeId" class="text-[10px] text-gray-400">
                · {{ placeLabel(entry.placeId) }}
              </span>
            </UBadge>
          </template>
          <span v-else class="text-xs text-gray-400">-</span>
        </div>
      </template>

      <template #actions-cell="{ row }">
        <div @click.stop>
          <AppRowActions
            v-if="canManageTeams && isTeamNotJoinRequest(row.original)"
            size="xs"
            variant="solid"
            :edit-icon="APP_ICONS.settings"
            :show-delete="canDeleteTeam(row.original)"
            @edit="openUpdateModal(row.original)"
            @delete="deleteTeam(row.original)"
          >
            <UButton
              v-if="row.original.players.length < 2"
              @click="openAddPlayerModal(row.original.id)"
            >
              <template #leading>
                <IconAddUser class="text-base" />
              </template>
            </UButton>
          </AppRowActions>
        </div>
      </template>

      <template #expanded="{ row }">
        <div
          class="border-t border-gray-200/90 bg-linear-to-b from-gray-50/90 to-white px-3 py-4 dark:border-gray-800 dark:from-gray-950/80 dark:to-gray-900/60 sm:px-5"
        >
          <div class="mb-3 flex flex-wrap items-center gap-2">
            <UIcon name="i-mdi-account-multiple" class="size-5 text-primary" />
            <span class="text-sm font-bold text-gray-800 dark:text-gray-100">لاعبو الفريق</span>
            <UBadge color="neutral" variant="soft" size="xs" class="rounded-full">
              {{ row.original.players?.length ?? 0 }}
            </UBadge>
          </div>

          <div
            v-if="!row.original.players?.length"
            class="rounded-xl border border-dashed border-gray-300 px-4 py-6 text-center text-sm text-gray-500 dark:border-gray-700"
          >
            لا يوجد لاعبون في هذا الفريق
          </div>

          <div v-else class="grid gap-3 sm:grid-cols-2">
            <PlayerContactCard
              v-for="player in row.original.players"
              :key="player.id"
              :player="player"
            >
              <template
                v-if="canManageTeams && isTeamNotJoinRequest(row.original)"
                #actions
              >
                <UButton
                  icon="i-lucide-x"
                  color="error"
                  variant="ghost"
                  size="xs"
                  square
                  @click.stop="removePlayer(row.original, player.id)"
                />
                <UButton
                  icon="i-material-symbols:settings"
                  color="warning"
                  variant="ghost"
                  size="xs"
                  square
                  @click.stop="openUpdatePlayerModal(row.original, player)"
                />
              </template>
            </PlayerContactCard>
          </div>
        </div>
      </template>
    </UTable>
    <AppPagination v-model:page="page" :total="total" />
  </AppListCard>

  <AppFormDrawer
    v-model:open="isDrawerOpen"
    :title="drawerConfig.title"
    :description="drawerConfig.description"
    hide-footer
  >
    <template #body>
      <div class="flex-1 p-3 sm:p-4 md:p-6 min-h-0">
        <TournamentTeamAddForm
          v-if="drawerMode === 'add'"
          @close="closeDrawer"
        />
        <TournamentTeamUpdateForm
          v-else-if="drawerMode === 'update'"
          :team="selectedTeam!"
          @close="closeDrawer"
        />
        <TournamentTeamAddPlayerForm
          v-else-if="drawerMode === 'addPlayer'"
          :teamId="selectedTeamId!.toString()"
          ref="addPlayerForm"
          @close="closeDrawer"
        />
        <TournamentTeamUpdatePlayerForm
          v-else-if="drawerMode === 'updatePlayer'"
          :player="selectedPlayer!"
          @close="closeDrawer"
        />
      </div>
    </template>
  </AppFormDrawer>
</template>

<script lang="ts" setup>
import { useDebounceFn } from "@vueuse/core";
import type {
  IPlayer,
  ITeam,
  TournamentTeamStageFilter,
  TournamentTeamStateFilter,
} from "~/features/tournament/models/tournamentTeam";
import { TournamentDetailedState } from "~/features/tournament/models/tournament";
import TournamentTeamAddForm from "~/features/tournament/teams/components/AddForm.vue";
import TournamentTeamUpdateForm from "~/features/tournament/teams/components/UpdateForm.vue";
import TournamentTeamAddPlayerForm from "~/features/tournament/teams/components/AddPlayerForm.vue";
import TournamentTeamUpdatePlayerForm from "~/features/tournament/teams/components/UpdatePlayerForm.vue";
import PlayerContactCard from "~/features/tournament/teams/components/PlayerContactCard.vue";
import { useSingleTournament } from "~/features/tournament/detail/composables/api/useSingleTournament";
import { useTourrnamentTeam } from "~/features/tournament/teams/composables/tourrnamentTeam";
import { useTournamentPlaces } from "~/features/tournament/composables/useTournamentPlaces";
import { useMyAuthStore } from "~/store/Auth";

const props = defineProps<{
  tournamentId?: string;
}>();

const tablekey = ref(Date.now());
const route = useRoute();
const tour_id = props.tournamentId ?? route.params.id.toString();
const authStore = useMyAuthStore();

const getTourREQ = await useSingleTournament().getSingelTournament(tour_id, {
  immediate: false,
});

if (!getTourREQ.data.value?.tournament) {
  await getTourREQ.refresh();
}

const tour = computed(() => getTourREQ.data.value?.tournament);
const { placeLabel } = useTournamentPlaces(() => getTourREQ.data.value);

const canManageTeams = computed(() => {
  const state = tour.value?.detailedState;
  const inValidState =
    state === TournamentDetailedState.ManagingTeams ||
    state === TournamentDetailedState.ManagingFinalStageQualifiedTeams;
  if (!inValidState) return false;

  return authStore.can(PERMISSIONS.teams.manage, { tournamentId: tour_id });
});

const page = ref(1);
/** `"All"` = no StageFilter (all stages). Empty string is invalid for USelect. */
const stageFilter = ref<"All" | TournamentTeamStageFilter>("All");
const stateFilter = ref<TournamentTeamStateFilter>("All");
const searchInput = ref("");
const searchToken = ref<string | null>(null);

const stageFilterOptions = [
  { label: "الكل", value: "All" },
  { label: "نهائي", value: "Final" },
  { label: "تصفيات", value: "Qualification" },
] as const;

const stateFilterOptions = [
  { label: "الكل", value: "All" },
  { label: "نشط", value: "Active" },
  { label: "منسحب", value: "Withdrawn" },
] as const;

const teamsQueryParams = () => ({
  page: page.value,
  stageFilter:
    stageFilter.value === "All"
      ? null
      : (stageFilter.value as TournamentTeamStageFilter),
  state: stateFilter.value,
  searchToken: searchToken.value,
});

const getTeamsREQ = await useTourrnamentTeam().getAllTourTeams();
await getTeamsREQ.fetchREQ(tour_id, teamsQueryParams());

const total = computed(() => getTeamsREQ.data.value?.totalCount ?? 0);
const isDrawerOpen = ref(false);
const drawerMode = ref<
  "add" | "update" | "addPlayer" | "updatePlayer" | null
>(null);
const selectedTeam = ref<ITeam | null>(null);
const selectedPlayer = ref<IPlayer | null>(null);
const selectedTeamId = ref<number | string | null>(null);
const overlay = useOverlay();

const expandedRows = ref<Record<string, boolean>>({});

const drawerConfig = computed(() => {
  switch (drawerMode.value) {
    case "add":
      return { title: "إضافة فريق جديد", description: "إضافة فريق جديد" };
    case "update":
      return { title: "تعديل الفريق", description: "تعديل بيانات الفريق" };
    case "addPlayer":
      return {
        title: "إضافة لاعب للفريق",
        description: "إضافة لاعب جديد للفريق",
      };
    case "updatePlayer":
      return {
        title: "تعديل اللاعب",
        description: "تعديل بيانات اللاعب",
      };
    default:
      return { title: "", description: "" };
  }
});

const openDrawer = (
  mode: "add" | "update" | "addPlayer" | "updatePlayer",
  data?: any,
) => {
  drawerMode.value = mode;
  if (mode === "update" && data) selectedTeam.value = data;
  else if (mode === "addPlayer" && data) selectedTeamId.value = data;
  else if (mode === "updatePlayer" && data) selectedPlayer.value = data.player;
  isDrawerOpen.value = true;
};

const closeDrawer = async () => {
  isDrawerOpen.value = false;
  drawerMode.value = null;
  selectedTeam.value = null;
  selectedTeamId.value = null;
  tablekey.value = Date.now();
  await getTeamsREQ.fetchREQ(tour_id, teamsQueryParams());
};

const teams = computed(() => getTeamsREQ.data.value?.items ?? []);
const teamsNumber = computed(() => getTeamsREQ.data.value?.totalCount ?? 0);

async function refreshTeamsList() {
  expandedRows.value = {};
  await getTeamsREQ.fetchREQ(tour_id, teamsQueryParams());
}

watch(page, async () => {
  await refreshTeamsList();
});

watch([stageFilter, stateFilter], async () => {
  if (page.value !== 1) {
    page.value = 1;
    return;
  }
  await refreshTeamsList();
});

watch(
  searchInput,
  useDebounceFn((value: string) => {
    const next = value.trim() ? value.trim() : null;
    if (searchToken.value === next) return;
    searchToken.value = next;
    if (page.value !== 1) {
      page.value = 1;
      return;
    }
    void refreshTeamsList();
  }, 400),
);

const columns = [
  { id: "expand", header: "" },
  { header: "الاسم", accessorKey: "name" },
  { header: "اللاعبين", accessorKey: "playersCount" },
  { header: "المرحلة والمكان", accessorKey: "stageEntries" },
  { header: "الإجراءات", id: "actions" },
];

const { confirm } = useAppConfirm();
const { confirmDelete } = useConfirmDelete();
const delteTeamREQ = await useTourrnamentTeam().deleteTourTeam();

const canDeleteTeam = (team: ITeam) => {
  if (team.teamJoinRequestId != null) return false;
  if (team.hasGroupLink || (team.groupLinks && team.groupLinks.length > 0)) {
    return false;
  }
  return true;
};

const deleteTeam = async (row: ITeam) => {
  const selectedteam = teams.value?.find((t) => t.id === row.id);
  if (selectedteam) {
    await confirmDelete({
      message: `هل أنت متأكد من حذف الفريق "${selectedteam.name}"؟`,
      action: async () => {
        await delteTeamREQ.fetchREQ(tour_id, selectedteam.id.toString());
        return delteTeamREQ.status.value === "success";
      },
      errorDescription: () => toErrorMessage(delteTeamREQ.error.value),
      onSuccess: () => getTeamsREQ.fetchREQ(tour_id, teamsQueryParams()),
    });
  }
};

const openUpdateModal = (row: ITeam) => openDrawer("update", row);
const openAddPlayerModal = (team_id: number | string) =>
  openDrawer("addPlayer", team_id);
const openUpdatePlayerModal = (row: ITeam, player: IPlayer) =>
  openDrawer("updatePlayer", { team: row, player: player });

const deleteREQ = await useTourrnamentTeam().removePlayerFromTeam();
const removePlayer = async (row: ITeam, player_id: string) => {
  const selectedplayer = row.players.find((p) => p.id === player_id);
  if (selectedplayer) {
    if (
      await confirm(
        `هل أنت متأكد من جعل اللاعب "${selectedplayer.name}" لاعب حر بدلا من لاعب في الفريق "${row.name}"؟`,
      )
    ) {
      await deleteREQ.fetchREQ(tour_id, row.id.toString(), player_id);
      await getTeamsREQ.fetchREQ(tour_id, teamsQueryParams());
    }
  }
};

const isTeamNotJoinRequest = (team: ITeam) => {
  return team.teamJoinRequestId == null;
};

function toggleTeamExpand(row: { original: ITeam; getIsExpanded: () => boolean; toggleExpanded: () => void }) {
  row.toggleExpanded();
}

const onTeamRowSelect = (
  eventOrRow: unknown,
  maybeRow?: { original: ITeam; getIsExpanded: () => boolean; toggleExpanded: () => void },
) => {
  const row =
    maybeRow ??
    (eventOrRow as {
      original: ITeam;
      getIsExpanded: () => boolean;
      toggleExpanded: () => void;
    });
  if (!row?.toggleExpanded || !row?.original) return;
  toggleTeamExpand(row);
};
</script>
