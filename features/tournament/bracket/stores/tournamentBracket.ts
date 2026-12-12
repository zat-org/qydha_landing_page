import { defineStore } from 'pinia';
import type { HubConnection } from '@microsoft/signalr';
import {
  type Group,
  type Match,
  type RoundGroupDetails,
  parseGroupMatchesPayload,
  readIsRequesterPlaceModerator,
} from '~/features/tournament/models/group';
import type { IMatchData, IMathStat } from '~/features/tournament/models/MatchStat';
import { useGroup } from '~/features/tournament/group/composables/group';
import { useMyAuthStore } from '~/store/Auth';
import { normalizeMatchState } from '~/features/tournament/match/utils/matchState.utils';
import {
  bracketGroupsProbeOrder,
  defaultBracketGroup,
  defaultPlaceModeratorGroup,
  hasRequesterMatches,
  lastRequesterMatchId,
} from '~/features/tournament/bracket/utils/defaultBracketGroup';

export const useTournamentBracketStore = defineStore('tournamentBracket', () => {
  const router = useRouter();
  // Nuxt's global useRoute() keeps the previous page's route until the next
  // page's async setup resolves, and initStore runs inside that setup.
  const route = {
    get params() { return router.currentRoute.value.params; },
    get query() { return router.currentRoute.value.query; },
    get path() { return router.currentRoute.value.path; },
  };
  const authStore = useMyAuthStore();
  const groupApi = useGroup();
  const games = ref<{ id: string; game: IMatchData; statistics: IMathStat }[]>(
    [],
  );
  const gameFetchInFlight = new Map<string, Promise<void>>();
  const { $qaydhaapi } = useNuxtApp();
  const selectedTournamentId = ref<string>(route.params.id?.toString() || '');
  const tournament = ref<{ data: Group; matches: Match[] }[]>([]);
  const connection = ref<HubConnection>();
  const rounds = ref<RoundGroupDetails['rounds']>([]);
  const selectedRound = ref<RoundGroupDetails['rounds'][0]>();
  const handleRoundSelection = (roundId: string) => {
    if (selectedRound.value?.id == roundId) {
      selectedRound.value = undefined;
      return;
    }
    selectedRound.value = rounds.value.find((r) => r.id == roundId);
  };

  const groupsREQ = groupApi.getGroups(() => selectedTournamentId.value);
  const matchesREQ = groupApi.getGroupMatches(
    route.params.id?.toString() || '',
    '',
    { immediate: false },
  );
  const roundsREQ = groupApi.getRoundsGroupDetails(
    route.params.id?.toString() || '',
    '',
    { immediate: false },
  );
  const bracketRefreshPending = ref(false);
  const isBracketReady = ref(false);
  const groupDataPending = ref(false);

  const isBracketLoading = computed(() => {
    if (!isBracketReady.value) return true;
    if (bracketRefreshPending.value) return true;
    if (groupDataPending.value) return true;
    if (groupsREQ.status?.value === 'pending') return true;
    if (matchesREQ.status?.value === 'pending') return true;
    return false;
  });

  const matchesTree = computed((): Match[] | undefined => {
    if (!selectedGroup.value) return undefined;
    return selectedGroup.value.matches.filter(
      (m) =>
        m.level == 1 &&
        (!m.matchQualifyUsTeamFrom || m.matchQualifyUsTeamFrom === 'Winner') &&
        (!m.matchQualifyThemTeamFrom || m.matchQualifyThemTeamFrom === 'Winner'),
    );
  });
  const loserMatches = computed((): Match[] | undefined => {
    if (!selectedGroup.value) return undefined;
    return selectedGroup.value.matches.filter((m) => {
      if (
        m.matchQualifyUsTeamFrom === 'Loser' &&
        m.matchQualifyUsTeamId &&
        m.matchQualifyThemTeamFrom === 'Loser' &&
        m.matchQualifyThemTeamId
      ) {
        return m;
      }
    });
  });
  const populateChildren = (match: Match | undefined, matches: Match[]) => {
    if (!match) return;
    if (match.matchQualifyThemTeamId)
      match.matchQualifyThemTeam = matches.find(
        (m) => m.id == match.matchQualifyThemTeamId,
      );
    if (match.matchQualifyUsTeamId)
      match.matchQualifyUsTeam = matches.find(
        (m) => m.id == match.matchQualifyUsTeamId,
      );
    populateChildren(match.matchQualifyThemTeam, matches);
    populateChildren(match.matchQualifyUsTeam, matches);
  };

  const linkParentMatches = (matches: Match[]) => {
    for (const m of matches) {
      if (m.matchQualifyUsTeamId) {
        const child = matches.find((c) => c.id === m.matchQualifyUsTeamId);
        if (child) child.parentMatch = m;
      }
      if (m.matchQualifyThemTeamId) {
        const child = matches.find((c) => c.id === m.matchQualifyThemTeamId);
        if (child) child.parentMatch = m;
      }
    }
  };

  const linkMatchTree = (matches: Match[]) => {
    for (const m of matches) {
      m.matchQualifyUsTeam = undefined;
      m.matchQualifyThemTeam = undefined;
      m.parentMatch = null;
    }

    const heads = matches.filter(
      (m) =>
        m.level == 1 &&
        (!m.matchQualifyUsTeamFrom || m.matchQualifyUsTeamFrom === 'Winner') &&
        (!m.matchQualifyThemTeamFrom || m.matchQualifyThemTeamFrom === 'Winner'),
    );

    for (const head of heads) {
      populateChildren(head, matches);
    }
    linkParentMatches(matches);
  };

  const syncTournamentFromGroups = (groups: Group[]) => {
    const previousById = new Map(
      tournament.value.map((entry) => [entry.data.id, entry]),
    );

    tournament.value = groups.map((g) => {
      const previous = previousById.get(g.id);
      return {
        data: {
          ...g,
          requesterMatchIds:
            g.requesterMatchIds?.length
              ? g.requesterMatchIds
              : previous?.data.requesterMatchIds,
          isRequesterPlaceModerator:
            readIsRequesterPlaceModerator(g) ??
            previous?.data.isRequesterPlaceModerator ??
            false,
        },
        matches: previous?.matches ?? [],
      };
    });
  };

  watch(
    () => groupsREQ.data.value?.groups,
    (newGroups) => {
      if (newGroups && newGroups.length > 0) {
        syncTournamentFromGroups(newGroups);
      }
    },
    { immediate: true },
  );

  const applyMatchesToGroup = (
    groupId: string,
    matches: Match[],
    requesterMatchIds?: string[],
    isRequesterPlaceModerator?: boolean,
  ) => {
    const entry = tournament.value.find((e) => e.data.id === groupId);
    if (!entry) return;
    // Link on a plain array first, then assign once so layout/computeds
    // always see qualify IDs + nested refs together.
    linkMatchTree(matches);
    entry.matches = matches;
    if (requesterMatchIds !== undefined) {
      entry.data.requesterMatchIds = requesterMatchIds;
    }
    if (isRequesterPlaceModerator !== undefined) {
      entry.data.isRequesterPlaceModerator = isRequesterPlaceModerator;
    }
  };

  const canViewAllGroups = () => authStore.can(PERMISSIONS.groups.viewAll);

  const preferredGroupWithoutQuery = (groups: Group[]) => {
    if (!canViewAllGroups()) {
      const moderatorGroup = defaultPlaceModeratorGroup(groups);
      if (moderatorGroup) return moderatorGroup;
    }
    return defaultBracketGroup(groups);
  };

  const selectedGroup = computed(() => {
    if (tournament.value.length === 0) return null;
    const allGroups = tournament.value.map((entry) => entry.data);
    const fallbackId = preferredGroupWithoutQuery(allGroups)?.id;
    const fallback =
      tournament.value.find((entry) => entry.data.id === fallbackId) ??
      tournament.value[0];
    const groupIdStr = route.query.group as string | undefined;
    if (!groupIdStr) return fallback;
    return (
      tournament.value.find((g) => g.data.id === groupIdStr) ?? fallback
    );
  });

  const isRequesterMatch = (matchId: string) => {
    const ids = selectedGroup.value?.data.requesterMatchIds ?? [];
    return ids.some((id) => String(id) === String(matchId));
  };

  const requesterGroup = computed(() => {
    const groups = tournament.value.map((entry) => entry.data);
    const target = defaultBracketGroup(groups);
    return target && hasRequesterMatches(target) ? target : undefined;
  });

  const myMatchId = computed(() =>
    lastRequesterMatchId(requesterGroup.value?.requesterMatchIds),
  );

  const myMatchFocusNonce = ref(0);

  const goToMyMatch = async () => {
    const group = requesterGroup.value;
    const matchId = myMatchId.value;
    if (!group || !matchId) return;
    await syncGroupQuery(group.id);
    myMatchFocusNonce.value += 1;
  };

  const loadMatchesForGroup = async (
    tournamentId: string,
    groupId: string,
    forceMatches = false,
  ) => {
    const entry = tournament.value.find((e) => e.data.id === groupId);
    if (entry && entry.matches.length > 0 && !forceMatches) {
      return;
    }

    await matchesREQ.fetchREQ(tournamentId, groupId);
    if (matchesREQ.status.value === 'success' && matchesREQ.data?.value) {
      const payload = parseGroupMatchesPayload(matchesREQ.data.value);
      applyMatchesToGroup(
        groupId,
        payload.matches,
        payload.requesterMatchIds,
        payload.isRequesterPlaceModerator,
      );
    }
  };

  const fetchGroupData = async (groupId: string, forceMatches = false) => {
    const tournamentId =
      selectedTournamentId.value || route.params.id?.toString() || '';
    if (!tournamentId || !groupId) {
      groupDataPending.value = false;
      return;
    }

    const entry = tournament.value.find((e) => e.data.id === groupId);
    const needsMatchesFetch =
      forceMatches || !entry || entry.matches.length === 0;
    if (needsMatchesFetch) {
      groupDataPending.value = true;
    }

    try {
      if (authStore.can(PERMISSIONS.rounds.read, { tournamentId })) {
        await roundsREQ.fetchREQ(tournamentId, groupId);
        if (roundsREQ.status.value === 'success' && roundsREQ.data?.value) {
          rounds.value = roundsREQ.data.value.rounds ?? [];
        }
      } else {
        rounds.value = [];
        selectedRound.value = undefined;
      }

      await loadMatchesForGroup(tournamentId, groupId, forceMatches);
    } finally {
      groupDataPending.value = false;
    }
  };

  const syncGroupQuery = async (groupId: string) => {
    if (route.query.group === groupId) return;
    await router.replace({
      path: route.path,
      query: { ...route.query, group: groupId },
    });
  };

  const resolveInitialGroupId = async (tournamentId: string) => {
    const groups = () => tournament.value.map((entry) => entry.data);

    if (!canViewAllGroups()) {
      let mine = defaultPlaceModeratorGroup(groups());
      if (!mine && authStore.user) {
        for (const group of bracketGroupsProbeOrder(groups())) {
          await loadMatchesForGroup(tournamentId, group.id, true);
          mine = defaultPlaceModeratorGroup(groups());
          if (mine) break;
        }
      }
      if (mine) {
        const queryGroup = route.query.group as string | undefined;
        const queryIsAssigned = groups().some(
          (group) =>
            group.id === queryGroup && group.isRequesterPlaceModerator,
        );
        return queryIsAssigned ? queryGroup : mine.id;
      }
    }

    const queryGroup = route.query.group as string | undefined;
    if (
      queryGroup &&
      tournament.value.some((entry) => entry.data.id === queryGroup)
    ) {
      return queryGroup;
    }

    let target = preferredGroupWithoutQuery(groups());

    if (authStore.user) {
      if (target && hasRequesterMatches(target)) {
        return target.id;
      }

      for (const group of bracketGroupsProbeOrder(groups())) {
        await loadMatchesForGroup(tournamentId, group.id, true);
        target = preferredGroupWithoutQuery(groups());
        if (target && hasRequesterMatches(target)) {
          return target.id;
        }
      }
    }

    return target?.id;
  };

  const skipSelectedGroupWatch = ref(false);

  watch(
    () => selectedGroup.value?.data.id,
    async (newGroupId) => {
      if (skipSelectedGroupWatch.value || !newGroupId) return;

      const entry = tournament.value.find((e) => e.data.id === newGroupId);
      if (!entry || entry.matches.length === 0) {
        groupDataPending.value = true;
      }

      await fetchGroupData(newGroupId);
    },
  );

  watch(
    () => ({
      hasGroups: tournament.value.length > 0,
      queryGroup: route.query.group,
    }),
    ({ hasGroups, queryGroup }) => {
      if (!hasGroups || queryGroup) return;
      const target = preferredGroupWithoutQuery(
        tournament.value.map((entry) => entry.data),
      );
      if (!target) return;
      router.replace({
        path: route.path,
        query: { ...route.query, group: target.id },
      });
    },
  );

  let connectedTournamentId = '';

  const closeConnection = () => {
    if (!connection.value) return;
    void connection.value.stop();
    connection.value = undefined;
    connectedTournamentId = '';
  };

  const resetTournamentState = () => {
    tournament.value = [];
    rounds.value = [];
    selectedRound.value = undefined;
    games.value = [];
  };

  const refreshBracket = async (_tournamentId: string) => {
    const sel = selectedGroup.value;
    if (!sel) return;

    const groupId = sel.data.id;
    bracketRefreshPending.value = true;
    try {
      await groupsREQ.refresh();

      const groups = groupsREQ.data.value?.groups;
      if (groups) syncTournamentFromGroups(groups);

      await fetchGroupData(groupId, true);
    } finally {
      bracketRefreshPending.value = false;
    }
  };

  const initStore = async () => {
    const tournamentId = route.params.id?.toString() || '';
    if (tournamentId !== selectedTournamentId.value) resetTournamentState();
    selectedTournamentId.value = tournamentId;

    isBracketReady.value = false;
    skipSelectedGroupWatch.value = true;
    try {
      tournament.value = [];
      await groupsREQ.refresh();
      if (groupsREQ.status?.value === 'error') return;

      const groups = groupsREQ.data.value?.groups ?? [];
      syncTournamentFromGroups(groups);

      const groupId = await resolveInitialGroupId(tournamentId);
      if (groupId) {
        await syncGroupQuery(groupId);
        await fetchGroupData(groupId, false);
      }
      if (myMatchId.value) {
        myMatchFocusNonce.value += 1;
      }
    } finally {
      skipSelectedGroupWatch.value = false;
      isBracketReady.value = true;
    }

    if (connection.value && connectedTournamentId !== tournamentId) {
      closeConnection();
    }
    if (!connection.value) {
      connectedTournamentId = tournamentId;
      connection.value = await initWebsocket(tournamentId);
    }
  };
  const upsertGame = (
    id: string,
    game: IMatchData,
    statistics: IMathStat,
  ) => {
    const index = games.value.findIndex((g) => g.id === id);
    const next = { id, game, statistics };
    if (index >= 0) {
      games.value.splice(index, 1, next);
      return;
    }
    games.value.push(next);
  };

  /** Keep bracket match lifecycle in sync from live game (no API). */
  const syncMatchFromLiveGame = (game: IMatchData) => {
    const gameId = String(game.id);
    for (const entry of tournament.value) {
      const match = entry.matches.find(
        (m) => m.qydhaGameId && String(m.qydhaGameId) === gameId,
      );
      if (!match) continue;
      match.state = normalizeMatchState(game.state);
      if (game.winner != null) {
        match.winner = game.winner;
      }
    }
  };

  /** Initial load only. Live scores come from websocket via upsertGame. */
  const fetchGame = async (id: string) => {
    if (!id) return;
    if (games.value.some((g) => g.id === id)) return;

    const inflight = gameFetchInFlight.get(id);
    if (inflight) {
      await inflight;
      return;
    }

    const promise = (async () => {
      try {
        const response = await $qaydhaapi<{
          data: { state: IMatchData; statistics: IMathStat };
          message?: string;
        }>(`baloot-games/${id}/data`);

        const payload =
          response && typeof response === "object" && "data" in response
            ? response.data
            : (response as unknown as {
                state: IMatchData;
                statistics: IMathStat;
              });

        if (!payload?.state || !payload?.statistics) return;
        upsertGame(id, payload.state, payload.statistics);
      } catch (error) {
        console.error("fetchGame failed", id, error);
      }
    })();

    gameFetchInFlight.set(id, promise);
    try {
      await promise;
    } finally {
      gameFetchInFlight.delete(id);
    }
  };

  /** Apply live game + stats from hub — no backend refetch. */
  const handleMatchStateChanged = (
    _eventName: string,
    game: string,
    statistics: string,
  ) => {
    const gameObject: IMatchData = JSON.parse(game);
    const statisticsObject: IMathStat = JSON.parse(statistics);
    upsertGame(gameObject.id, gameObject, statisticsObject);
    syncMatchFromLiveGame(gameObject);
  };
  const handleBracketChanged = (
    groupId: string,
    groupMatchesJson: string,
    requesterMatchIds?: string[],
    isRequesterPlaceModerator?: boolean,
  ) => {
    applyMatchesToGroup(
      groupId,
      JSON.parse(groupMatchesJson) as Match[],
      requesterMatchIds ?? [],
      isRequesterPlaceModerator,
    );
  };
  const handleBracketUpdated = (
    groupId: string,
    groupMatches: string,
    requesterMatchIds?: string[],
    isRequesterPlaceModerator?: boolean,
  ) => {
    applyMatchesToGroup(
      groupId,
      JSON.parse(groupMatches) as Match[],
      requesterMatchIds ?? [],
      isRequesterPlaceModerator,
    );
  };
  const joinTournamentGroup = async (
    conn: HubConnection,
    tournamentId: string,
  ) => {
    await conn.invoke('AddToTournamentGroup', tournamentId);
  };
  const initWebsocket = async (tournamentId: string) => {
    const signalR = await import('@microsoft/signalr');
    const config = useRuntimeConfig();
    const conn = new signalR.HubConnectionBuilder()
      .withUrl(`${config.public.qydhaapiBase}/tournaments-hub`, {
        accessTokenFactory: () => authStore.user?.jwtToken ?? '',
      })
      .withAutomaticReconnect()
      .build();

    conn.on('MatchStateChanged', handleMatchStateChanged);
    conn.on('TournamentBracketChanged', handleBracketChanged);
    conn.on('braket updated', handleBracketUpdated);
    conn.onreconnected(async () => {
      await joinTournamentGroup(conn, tournamentId);
    });

    try {
      await conn.start();
      await joinTournamentGroup(conn, tournamentId);
    } catch (error) {
      console.log('errror', error);
    }
    return conn;
  };
  return {
    initStore,
    refreshBracket,
    bracketRefreshPending,
    isBracketReady,
    isBracketLoading,
    tournament,
    matchesTree,
    loserMatches,
    selectedGroup,
    isRequesterMatch,
    myMatchId,
    myMatchFocusNonce,
    goToMyMatch,
    games,
    fetchGame,
    closeConnection,
    groupsREQ,
    matchesREQ,
    rounds,
    selectedRound,
    handleRoundSelection,
  };
});
