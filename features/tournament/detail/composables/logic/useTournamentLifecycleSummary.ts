import { formatDateTime } from "~/utils/formatDate";
import { GroupType, parseGroupMatchesPayload } from "~/features/tournament/models/group";
import type { DetailGroup, GroupMatchesPayload } from "~/features/tournament/models/group";
import type { DetailTournament } from "~/features/tournament/models/tournament";
import { TournamentDetailedState } from "~/features/tournament/models/tournament";
import type { GetTournamentPlace } from "~/features/tournament/models/place";
import type { TournamentTeamJoinRequestsSummary } from "~/features/tournament/models/TournamentJoinRequest";
import {
  pagedListTotal,
  unwrapApiData,
} from "~/features/tournament/join-request/composables/joinRequestQuery.utils";
import {
  getJoinRequestTargetPlaces,
  placeOptionLabel,
} from "~/features/tournament/join-request/composables/joinRequestPlaces.utils";
import { useAppQuery } from "~/composables/query/useAppQuery";
import { appQueryClient, invalidateAppQueries } from "~/composables/query/queryClient";
import { appKeys } from "~/composables/queryKeys";
import { lifecycleFetchNeedsForState } from "./lifecycleFetchNeeds";
import {
  aggregateMatches,
  buildFinalGroupSummary,
  buildPlacesTree,
  buildTeamsByPlace,
  type FinalGroupSummary,
  computePlaceRemaining,
  type JoinRequestPlaceSummaryRow,
  type JoinRequestsSummary,
  type PlaceTreeRow,
  type TeamsByPlaceRow,
} from "./tournamentLifecycleSummary.utils";

export function useTournamentLifecycleSummary(
  tour: Ref<DetailTournament | null | undefined>,
) {
  const { $api } = useNuxtApp();
  const tournamentId = computed(() => tour.value?.tournament.id ?? "");
  const detailedState = computed(
    () => tour.value?.tournament.detailedState,
  );
  const fetchNeeds = computed(() =>
    lifecycleFetchNeedsForState(detailedState.value),
  );

  const needPlaces = computed(
    () => Boolean(tournamentId.value) && fetchNeeds.value.places,
  );
  const needTeamsCount = computed(
    () => Boolean(tournamentId.value) && fetchNeeds.value.teamsCount,
  );
  const needJoinSummary = computed(
    () => Boolean(tournamentId.value) && fetchNeeds.value.joinSummary,
  );
  const needGroupMatches = computed(
    () => Boolean(tournamentId.value) && fetchNeeds.value.groupMatches,
  );
  const needFinalGroup = computed(
    () => Boolean(tournamentId.value) && fetchNeeds.value.finalGroup,
  );

  // ── Places (teams / join / groups panels) ──
  const placesQuery = useAppQuery<GetTournamentPlace[]>({
    queryKey: () => appKeys.tournaments.places(tournamentId.value),
    queryFn: () => $api(`/tournaments/${tournamentId.value}/places`),
    enabled: needPlaces,
  });

  const allPlaces = computed(() => placesQuery.data.value ?? []);

  const teamsPlaces = computed(() =>
    allPlaces.value.filter(
      (p) => p.stageType === "Qualification" || p.stageType === "Final",
    ),
  );

  const joinRequestPlaces = computed(() => allPlaces.value);

  // ── Teams total ──
  const teamsCountQuery = useAppQuery<number>({
    queryKey: () => appKeys.tournaments.teamsCount(tournamentId.value),
    queryFn: async () => {
      const res = await $api(`/tournaments/${tournamentId.value}/teams`, {
        query: { PageNumber: 1, PageSize: 1, State: "All" },
      });
      return pagedListTotal(res);
    },
    unwrap: false,
    enabled: needTeamsCount,
  });

  const totalTeams = computed(() => teamsCountQuery.data.value ?? 0);
  const teamsPending = computed(
    () =>
      (needPlaces.value && placesQuery.pending.value) ||
      (needTeamsCount.value && teamsCountQuery.pending.value),
  );

  const expectedTeams = computed(
    () => tour.value?.tournament.expectedTeamsCount ?? 0,
  );

  const teamsByPlace = computed<TeamsByPlaceRow[]>(() =>
    buildTeamsByPlace(teamsPlaces.value),
  );

  const unassignedTeamsCount = computed(() => {
    if (!teamsPlaces.value.length) return 0;
    const assigned = teamsByPlace.value.reduce(
      (sum, row) => sum + row.teamsCount,
      0,
    );
    return Math.max(0, totalTeams.value - assigned);
  });

  // ── Group matches / final linked teams ──
  const matchMap = ref(new Map<string, ReturnType<typeof aggregateMatches>>());
  const finalGroupTeamsLinked = ref(0);
  const matchesPending = ref(false);

  async function loadGroupMatches() {
    const id = tournamentId.value;
    const groups = tour.value?.tournament.groups ?? [];
    const wantsAll = needGroupMatches.value;
    const wantsFinal = needFinalGroup.value;

    if (!id || !groups.length || (!wantsAll && !wantsFinal)) {
      matchMap.value = new Map();
      finalGroupTeamsLinked.value = 0;
      return;
    }

    matchesPending.value = true;
    try {
      const finalGroup = groups.find(
        (g) => g.type === GroupType.Final || g.stageType === "Final",
      );
      const groupsToLoad = wantsAll
        ? groups
        : finalGroup
          ? [finalGroup]
          : [];

      const finalDetailPromise =
        wantsFinal && finalGroup
          ? appQueryClient
              .fetchQuery({
                queryKey: appKeys.tournaments.groupDetails(id, finalGroup.id),
                queryFn: async () => {
                  const res = await $api(
                    `/tournaments/${id}/groups/${finalGroup.id}`,
                  );
                  return unwrapApiData<DetailGroup>(res) ?? (res as DetailGroup);
                },
              })
              .catch(() => null)
          : Promise.resolve(null);

      const [finalDetail, ...matchResults] = await Promise.all([
        finalDetailPromise,
        ...groupsToLoad.map((group) =>
          appQueryClient
            .fetchQuery({
              queryKey: appKeys.match("getGroupMatch", id, group.id),
              queryFn: async () => {
                const res = await $api(
                  `/tournaments/${id}/groups/${group.id}/matches`,
                );
                return (
                  unwrapApiData<GroupMatchesPayload>(res) ??
                  (res as GroupMatchesPayload)
                );
              },
            })
            .catch(() => ({ matches: [], requesterMatchIds: [] })),
        ),
      ]);

      if (wantsFinal) {
        finalGroupTeamsLinked.value = finalDetail?.teams?.length ?? 0;
      } else {
        finalGroupTeamsLinked.value = 0;
      }

      const entries = groupsToLoad.map((group, index) => {
        const payload = parseGroupMatchesPayload(matchResults[index]);
        return [group.id, aggregateMatches(payload.matches)] as const;
      });
      matchMap.value = new Map(entries);
    } catch {
      matchMap.value = new Map();
      finalGroupTeamsLinked.value = 0;
    } finally {
      matchesPending.value = false;
    }
  }

  watch(
    [
      () => tour.value?.tournament.groups?.map((g) => g.id).join(","),
      needGroupMatches,
      needFinalGroup,
    ],
    () => {
      void loadGroupMatches();
    },
    { immediate: true },
  );

  const placesTree = computed<PlaceTreeRow[]>(() =>
    buildPlacesTree(
      teamsPlaces.value.filter((p) => p.stageType === "Qualification"),
      tour.value?.tournament.groups ?? [],
      matchMap.value,
    ),
  );

  const finalGroup = computed(
    () =>
      tour.value?.tournament.groups?.find(
        (g) => g.type === GroupType.Final || g.stageType === "Final",
      ) ?? null,
  );

  const finalGroupSummary = computed<FinalGroupSummary | null>(() =>
    buildFinalGroupSummary(
      tour.value?.tournament.groups ?? [],
      finalGroupTeamsLinked.value,
      matchMap.value,
    ),
  );

  // ── Join chips: /summary + places ──
  const joinSummary = ref<JoinRequestsSummary | null>(null);
  const joinPending = ref(false);

  const canMutateJoinRequests = computed(
    () =>
      tour.value?.tournament.detailedState ===
      TournamentDetailedState.ManagingJoinRequests,
  );

  async function loadJoinSummary() {
    const id = tournamentId.value;
    const t = tour.value?.tournament;
    if (!id || !t || !needJoinSummary.value) {
      joinSummary.value = null;
      return;
    }

    joinPending.value = true;
    try {
      const [places, counts] = await Promise.all([
        appQueryClient.ensureQueryData({
          queryKey: appKeys.tournaments.places(id),
          queryFn: async () => {
            const res = await $api(`/tournaments/${id}/places`);
            return unwrapApiData<GetTournamentPlace[]>(res) ?? [];
          },
        }),
        appQueryClient.fetchQuery({
          queryKey: appKeys.tournaments.joinRequestSummary(id),
          queryFn: async () => {
            const res = await $api(
              `/tournaments/${id}/tournament-team-join-requests/summary`,
            );
            return (
              unwrapApiData<TournamentTeamJoinRequestsSummary>(res) ??
              (res as TournamentTeamJoinRequestsSummary)
            );
          },
        }),
      ]);

      const targetPlaces = getJoinRequestTargetPlaces(places);
      const isManagingJoinRequests =
        t.detailedState === TournamentDetailedState.ManagingJoinRequests;

      const placeRows: JoinRequestPlaceSummaryRow[] = [
        ...targetPlaces.map((place) => {
          const choseCount = place.selectedJoinRequestsCount ?? 0;
          const assignedCount = place.assignedJoinRequestsCount ?? 0;
          return {
            placeId: place.id,
            label: placeOptionLabel(place),
            capacity: place.competingTeamsCount,
            choseCount,
            assignedCount,
            remaining: computePlaceRemaining(
              place.competingTeamsCount,
              choseCount,
              assignedCount,
              isManagingJoinRequests,
            ),
          };
        }),
        {
          placeId: null,
          label: "بدون تفضيل مكان",
          isNoPreference: true,
          capacity: null,
          choseCount:
            counts.waitingOrganizerConsiderationWithoutSelectedQualificationsPlaceCount,
          assignedCount: null,
          remaining: null,
        },
      ];

      const start = formatDateTime(t.joinRequestStartAt);
      const end = formatDateTime(t.joinRequestEndAt);

      joinSummary.value = {
        total: counts.totalCount,
        max: t.joinRequestMaxCount,
        pending: counts.waitingOrganizerConsiderationCount,
        underReview: counts.waitingOrganizerApprovalCount,
        accepted: counts.approvedByOrganizerCount,
        waitingList: counts.inWaitingListCount,
        canceled: counts.canceledByOrganizerCount,
        noPreferenceWaiting:
          counts.waitingOrganizerConsiderationWithoutSelectedQualificationsPlaceCount,
        placeRows,
        joinWindow: `${start} – ${end}`,
        isManagingJoinRequests,
      };
    } catch {
      joinSummary.value = null;
    } finally {
      joinPending.value = false;
    }
  }

  watch(
    [tournamentId, detailedState, needJoinSummary],
    () => void loadJoinSummary(),
    { immediate: true },
  );

  const groupsHierarchyPending = computed(
    () => teamsPending.value || matchesPending.value,
  );

  async function refreshJoinSummary() {
    if (!needJoinSummary.value && !needPlaces.value) return;
    await Promise.all([
      needPlaces.value ? placesQuery.refresh() : Promise.resolve(),
      invalidateAppQueries(appKeys.tournamentJoinRequests),
    ]);
    await loadJoinSummary();
  }

  async function refreshTeams() {
    if (!needPlaces.value && !needTeamsCount.value) return;
    await Promise.all([
      needPlaces.value ? placesQuery.refresh() : Promise.resolve(),
      needTeamsCount.value ? teamsCountQuery.refresh() : Promise.resolve(),
    ]);
  }

  async function refresh() {
    await Promise.all([
      needPlaces.value ? placesQuery.refresh() : Promise.resolve(),
      needTeamsCount.value ? teamsCountQuery.refresh() : Promise.resolve(),
      needGroupMatches.value || needFinalGroup.value
        ? loadGroupMatches()
        : Promise.resolve(),
      needJoinSummary.value ? refreshJoinSummary() : Promise.resolve(),
    ]);
  }

  const tournament = computed(() => tour.value?.tournament ?? null);

  return {
    tournamentId,
    tournament,
    teamsPending,
    matchesPending,
    totalTeams,
    expectedTeams,
    teamsByPlace,
    unassignedTeamsCount,
    placesTree,
    groupsHierarchyPending,
    finalGroup,
    finalGroupSummary,
    detailedState,
    joinSummary,
    joinPending,
    joinRequestPlaces,
    canMutateJoinRequests,
    refreshJoinSummary,
    refreshTeams,
    refresh,
  };
}

export type TournamentLifecycleSummary = ReturnType<
  typeof useTournamentLifecycleSummary
>;
