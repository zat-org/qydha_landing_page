import type {
  GetTournamentTeamsQuery,
  ITeam,
  ITeamCreate,
  TournamentTeamStageFilter,
  TournamentTeamStateFilter,
} from "~/features/tournament/models/tournamentTeam";
import { PlayerState } from "~/features/tournament/models/Player";
import { invalidateAppQueries } from "~/composables/query/queryClient";
import { appKeys } from "~/composables/queryKeys";
import { useManualAppQuery } from "~/features/tournament/shared/composables/useManualAppQuery";
import { useTournamentMutation } from "~/features/tournament/shared/composables/useTournamentMutation";
import { invalidateTournamentTeams } from "~/features/tournament/shared/tournamentQueryInvalidation";

/** جلب أكبر عدد ممكن من الفرق غير المرتبطة بالمجموعة في طلب واحد (قد يفرض الخادم حداً أقصى أقل) */
const NOT_IN_GROUP_TEAMS_PAGE_SIZE = 10_000;

type TeamsPage = {
  items: ITeam[];
  totalCount: number;
  currentPage: number;
};

export type GetAllTourTeamsParams = {
  page?: number;
  stageFilter?: TournamentTeamStageFilter | null;
  state?: TournamentTeamStateFilter;
  searchToken?: string | null;
};

export const useTourrnamentTeam = () => {
  const { $api } = useNuxtApp();

  const getTourTeam = () => {
    const fetchREQ = async (
      tour_id: string,
      team_id: string,
    ): Promise<ITeam | null> => {
      const res = await $api<{ data: ITeam } | ITeam>(
        `/tournaments/${tour_id}/teams/${team_id}`,
      );
      if (res && typeof res === "object" && "data" in res) {
        return res.data ?? null;
      }
      return (res as ITeam) ?? null;
    };

    return { fetchREQ };
  };

  const getAllTourTeams = async () => {
    const tourId = ref();
    const page = ref(1);
    const stageFilter = ref<TournamentTeamStageFilter | null>(null);
    const state = ref<TournamentTeamStateFilter>("All");
    const searchToken = ref<string | null>(null);
    const { data, pending, error, refresh, status, execute } =
      useManualAppQuery<TeamsPage>({
        queryKey: () =>
          appKeys.tournaments.teams({
            tourId: tourId.value,
            page: page.value,
            stageFilter: stageFilter.value,
            state: state.value,
            searchToken: searchToken.value,
          }),
        queryFn: () => {
          const query: GetTournamentTeamsQuery = {
            PageNumber: page.value,
            State: state.value,
          };
          if (stageFilter.value) {
            query.StageFilter = stageFilter.value;
          }
          if (searchToken.value) {
            query.SearchToken = searchToken.value;
          }
          return $api(`/tournaments/${tourId.value}/teams`, { query });
        },
      });

    const fetchREQ = async (
      tour_id: string,
      _pageOrParams: number | GetAllTourTeamsParams = 1,
    ) => {
      const params: GetAllTourTeamsParams =
        typeof _pageOrParams === "number"
          ? { page: _pageOrParams }
          : _pageOrParams;

      page.value = params.page ?? 1;
      tourId.value = tour_id;
      if (params.stageFilter !== undefined) {
        stageFilter.value = params.stageFilter;
      }
      if (params.state !== undefined) {
        state.value = params.state;
      }
      if (params.searchToken !== undefined) {
        searchToken.value = params.searchToken;
      }
      await execute();
    };
    return { data, pending, error, refresh, status, fetchREQ };
  };

  const getNotInGroupTourTeams = async () => {
    const tourId = ref<string>();
    const page = ref<number>();
    const groupId = ref<string>();
    const pageSize = ref<number>(NOT_IN_GROUP_TEAMS_PAGE_SIZE);
    const { data, pending, error, refresh, status, execute } =
      useManualAppQuery<TeamsPage>({
        queryKey: () =>
          appKeys.tournaments.notInGroupTeams({
            tourId: tourId.value,
            page: page.value,
            groupId: groupId.value,
            pageSize: pageSize.value,
          }),
        queryFn: () =>
          $api(`/tournaments/${tourId.value}/teams`, {
            query: {
              PageNumber: page.value,
              PageSize: pageSize.value,
              notInGroupId: groupId.value,
              playersCount: 2,
              State: "All",
            },
          }),
      });
    const fetchREQ = async (
      tour_id: string,
      _groupId: string,
      _page: number = 1,
      _pageSize: number = NOT_IN_GROUP_TEAMS_PAGE_SIZE,
    ) => {
      page.value = _page;
      tourId.value = tour_id;
      groupId.value = _groupId;
      pageSize.value = _pageSize;
      await execute();
    };
    return { data, pending, error, refresh, status, fetchREQ };
  };

  const addTourTeam = () =>
    useTournamentMutation(
      async (tour_id: string, newTeam: ITeamCreate) => {
        await $api(`/tournaments/${tour_id}/teams`, {
          method: "post",
          body: [newTeam],
        });
      },
      { onSuccess: () => invalidateTournamentTeams() },
    );

  const deleteTourTeam = () =>
    useTournamentMutation(
      async (tour_id: string, team_id: string) => {
        await $api(`/tournaments/${tour_id}/teams/${team_id}`, {
          method: "delete",
        });
      },
      { onSuccess: () => invalidateTournamentTeams() },
    );

  const updateTourTeamName = () =>
    useTournamentMutation(
      async (tour_id: string, team_id: string, { name }: { name: string }) => {
        await $api(`/tournaments/${tour_id}/teams/${team_id}`, {
          method: "put",
          body: { name },
        });
      },
      { onSuccess: () => invalidateTournamentTeams() },
    );

  const updateTourTeamStatus = () =>
    useTournamentMutation(
      async (tour_id: string, team_id: string, teamStatus: PlayerState) => {
        await $api(`/tournaments/${tour_id}/teams/${team_id}/status`, {
          method: "patch",
          body: { status: teamStatus },
        });
      },
      { onSuccess: () => invalidateTournamentTeams() },
    );

  const acceptTourTeam = () =>
    useTournamentMutation(
      async (tour_id: string, team_id: string) => {
        await $api(`/tournaments/${tour_id}/teams/${team_id}/accept`, {
          method: "post",
        });
      },
      { onSuccess: () => invalidateTournamentTeams() },
    );

  const refuseTourTeam = () =>
    useTournamentMutation(
      async (tour_id: string, team_id: string) => {
        await $api(`/tournaments/${tour_id}/teams/${team_id}/refuse`, {
          method: "post",
        });
      },
      { onSuccess: () => invalidateTournamentTeams() },
    );

  const addPlayerToTeam = () =>
    useTournamentMutation(
      async (tour_id: string, team_id: string, player_id: string) => {
        await $api(
          `/tournaments/${tour_id}/teams/${team_id}/players/${player_id}`,
          { method: "post" },
        );
      },
      { onSuccess: () => invalidateTournamentTeams() },
    );

  const removePlayerFromTeam = () =>
    useTournamentMutation(
      async (tour_id: string, team_id: string, player_id: string) => {
        await $api(
          `/tournaments/${tour_id}/teams/${team_id}/players/${player_id}`,
          { method: "delete" },
        );
      },
      { onSuccess: () => invalidateTournamentTeams() },
    );

  const imprtTeamsFromExcel = () => {
    const { pending, status, error, fetchREQ } = useTournamentMutation(
      async (tour_id: string, file: File) => {
        const body = new FormData();
        body.append("file", file);
        await $api(`/tournaments/${tour_id}/teams/import`, {
          method: "post",
          body,
        });
      },
      { onSuccess: () => invalidateTournamentTeams() },
    );
    const result = { pending, status, error };

    return { result, fetchREQ };
  };

  const linkTeamToGroup = () =>
    useTournamentMutation(
      async (tour_id: string, group_id: string, team_ids: string[]) => {
        await $api(`/tournaments/${tour_id}/groups/${group_id}/teams-links`, {
          method: "post",
          body: { teamsIds: team_ids },
        });
      },
      {
        onSuccess: (_data, [tour_id, group_id]) =>
          invalidateAppQueries(appKeys.tournaments.groupDetails(tour_id, group_id)),
      },
    );

  const unlinkTeamFromGroup = () =>
    useTournamentMutation(
      async (tour_id: string, group_id: string, team_ids: string[]) => {
        await $api(`/tournaments/${tour_id}/groups/${group_id}/teams-links`, {
          method: "delete",
          body: { teamsIds: team_ids },
        });
      },
      {
        onSuccess: async (_data, [tour_id, group_id]) => {
          await Promise.all([
            invalidateAppQueries(appKeys.tournaments.groupDetails(tour_id, group_id)),
            invalidateAppQueries(appKeys.tournamentNotInGroupTeams),
          ]);
        },
      },
    );

  return {
    getTourTeam,
    getAllTourTeams,
    getNotInGroupTourTeams,
    addTourTeam,
    deleteTourTeam,
    updateTourTeamName,
    updateTourTeamStatus,
    acceptTourTeam,
    refuseTourTeam,
    addPlayerToTeam,
    removePlayerFromTeam,
    imprtTeamsFromExcel,
    linkTeamToGroup,
    unlinkTeamFromGroup,
  };
};
