import type {
  CreateMatch,
  DetailGroup,
  Group,
  GroupMatchesPayload,
  RoundGroupDetails,
} from "~/features/tournament/models/group";
import { useMyAuthStore } from "~/store/Auth";
import type { MaybeRefOrGetter } from "vue";
import type { Privilege } from "~/models/user";
import type { TournamentRoundUpdate } from "~/features/tournament/models/tournamentRound";
import { useAppQuery } from "~/composables/query/useAppQuery";
import { invalidateAppQueries } from "~/composables/query/queryClient";
import { appKeys } from "~/composables/queryKeys";
import {
  awaitInitialQuery,
  useManualAppQuery,
} from "~/features/tournament/shared/composables/useManualAppQuery";
import { useTournamentMutation } from "~/features/tournament/shared/composables/useTournamentMutation";
import {
  invalidateTournamentOverview,
  roundsGroupDetailsKey,
} from "~/features/tournament/shared/tournamentQueryInvalidation";

type GroupsPayload = {
  groups: Group[];
  requesterPrivilege: {
    permissions: string[] | null;
    privilege: Privilege;
  };
};

type GetGroupsFilters = {
  stageId?: string;
  placeId?: string;
};

export const useGroup = () => {
  const userStore = useMyAuthStore();
  const { $api } = useNuxtApp();

  const getGroups = (
    tourid: MaybeRefOrGetter<string>,
    filters?: GetGroupsFilters,
  ) => {
    const { data, pending, error, refresh, status, execute } =
      useAppQuery<GroupsPayload>({
        queryKey: () => appKeys.tournaments.groups(toValue(tourid), filters),
        queryFn: () =>
          $api(`/tournaments/${toValue(tourid)}/groups`, {
            query: {
              ...(filters?.stageId ? { stageId: filters.stageId } : {}),
              ...(filters?.placeId ? { placeId: filters.placeId } : {}),
            },
          }),
        enabled: () => !!toValue(tourid),
      });

    watch(
      [status, data],
      () => {
        if (status.value == "success" && data.value) {
          userStore.setTournamentAccess(toValue(tourid), data.value.requesterPrivilege);
        }
      },
      { immediate: true },
    );

    return { data, pending, error, refresh, status, execute };
  };

  const getGroupDetails = async (tour_id: string, group_id: string) => {
    const result = useAppQuery<DetailGroup>({
      queryKey: () => appKeys.tournaments.groupDetails(tour_id, group_id),
      queryFn: () => $api(`tournaments/${tour_id}/groups/${group_id}`),
    });
    await awaitInitialQuery(result);
    return result;
  };

  const getRoundsGroupDetails = (
    tour_id: string,
    group_id: string,
    options: { immediate: boolean } = { immediate: true },
  ) => {
    const TOURID = ref(tour_id);
    const GROUPID = ref(group_id);

    const result = useManualAppQuery<RoundGroupDetails>({
      queryKey: () => roundsGroupDetailsKey(TOURID.value, GROUPID.value),
      queryFn: () =>
        $api(`tournaments/${TOURID.value}/groups/${GROUPID.value}/rounds`),
      immediate: options.immediate,
    });
    const fetchREQ = async (_tour_id: string, _group_id: string) => {
      TOURID.value = _tour_id;
      GROUPID.value = _group_id;
      await result.execute();
    };
    return { ...result, fetchREQ };
  };

  const getGroupMatches = (
    tour_id: string,
    group_id: string,
    options: { immediate: boolean } = { immediate: false },
  ) => {
    const TOURID = ref(tour_id);
    const GROUPID = ref(group_id);

    const result = useManualAppQuery<GroupMatchesPayload>({
      queryKey: () =>
        appKeys.match("getGroupMatch", TOURID.value, GROUPID.value),
      queryFn: () =>
        $api(`tournaments/${TOURID.value}/groups/${GROUPID.value}/matches`),
      immediate: options.immediate,
    });

    const fetchREQ = async (_tour_id: string, _group_id: string) => {
      TOURID.value = _tour_id;
      GROUPID.value = _group_id;
      await result.execute();
    };

    return { ...result, fetchREQ };
  };

  const addAvailableTeamsToFinalGroup = () =>
    useTournamentMutation(
      async (_tour_id: string) => {
        await $api(`tournaments/${_tour_id}/groups/final/teams-links`, {
          method: "post",
        });
      },
      {
        onSuccess: (_data, [tour_id]) => invalidateTournamentOverview(tour_id),
      },
    );

  const updateTournamentRound = () =>
    useTournamentMutation(
      async (
        _tour_id: string,
        _round_id: string,
        _group_id: string,
        _body: TournamentRoundUpdate,
      ) => {
        await $api(
          `tournaments/${_tour_id}/groups/${_group_id}/rounds/${_round_id}`,
          { method: "put", body: _body },
        );
      },
      {
        onSuccess: (_data, [_tour_id, , _group_id]) =>
          invalidateAppQueries(roundsGroupDetailsKey(_tour_id, _group_id)),
      },
    );

  const ceateMatchesForGroup = () =>
    useTournamentMutation(
      async (_tour_id: string, _group_id: string, _body: CreateMatch) => {
        await $api(`tournaments/${_tour_id}/groups/${_group_id}/matches`, {
          method: "post",
          body: _body,
        });
      },
      { onSuccess: (_data, [_tour_id]) => invalidateTournamentOverview(_tour_id) },
    );

  const ceateMatchesForFinalGroup = () =>
    useTournamentMutation(
      async (_tour_id: string, _body: CreateMatch, _group_id?: string) => {
        await $api(`tournaments/${_tour_id}/generate-final-group-matches`, {
          method: "post",
          body: _body,
        });
      },
      {
        onSuccess: async (_data, [_tour_id, , _group_id]) => {
          await Promise.all([
            invalidateTournamentOverview(_tour_id),
            ...(_group_id
              ? [invalidateAppQueries(roundsGroupDetailsKey(_tour_id, _group_id))]
              : []),
          ]);
        },
      },
    );

  const unlinkTeamFromGroup = () =>
    useTournamentMutation(
      async (tour_id: string, group_id: string, teams_id: string[]) => {
        await $api(`/tournaments/${tour_id}/groups/${group_id}/teams-links`, {
          method: "delete",
          body: { teamsIds: teams_id },
        });
      },
      {
        onSuccess: (_data, [tour_id, group_id]) =>
          invalidateAppQueries(appKeys.tournaments.groupDetails(tour_id, group_id)),
      },
    );

  const revertGroupToLinkingState = () =>
    useTournamentMutation(
      async (tour_id: string, group_id: string) => {
        await $api(`/tournaments/${tour_id}/groups/${group_id}/matches`, {
          method: "delete",
        });
      },
      // groups prefix also covers every group-details query
      { onSuccess: (_data, [tour_id]) => invalidateTournamentOverview(tour_id) },
    );

  const revertFinalGroupGeneratedMatches = () =>
    useTournamentMutation(
      async (tour_id: string, _group_id: string) => {
        await $api(
          `/tournaments/${tour_id}/revert-final-group-generated-matches`,
          { method: "post" },
        );
      },
      { onSuccess: (_data, [tour_id]) => invalidateTournamentOverview(tour_id) },
    );

  return {
    getGroups,
    getGroupMatches,
    addAvailableTeamsToFinalGroup,
    getGroupDetails,
    unlinkTeamFromGroup,
    ceateMatchesForGroup,
    ceateMatchesForFinalGroup,
    getRoundsGroupDetails,
    updateTournamentRound,
    revertGroupToLinkingState,
    revertFinalGroupGeneratedMatches,
  };
};
