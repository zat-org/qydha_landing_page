import type {
  IPlayer,
  IPlayerCreate,
} from "~/features/tournament/models/tournamentTeam";
import { invalidateAppQueries } from "~/composables/query/queryClient";
import { appKeys } from "~/composables/queryKeys";
import { useManualAppQuery } from "~/features/tournament/shared/composables/useManualAppQuery";
import { useTournamentMutation } from "~/features/tournament/shared/composables/useTournamentMutation";

type PlayersPage = {
  items: IPlayer[];
  totalCount: number;
  currentPage: number;
};

const invalidatePlayers = () =>
  Promise.all([
    invalidateAppQueries(appKeys.tournamentPlayers),
    invalidateAppQueries(appKeys.tournamentTeams),
  ]);

export const useTournamentPlayer = () => {
  const { $api } = useNuxtApp();

  const addPlayer = () =>
    useTournamentMutation(
      async (tour_id: string, new_player: IPlayerCreate) => {
        await $api(`/tournaments/${tour_id}/players`, {
          method: "post",
          body: new_player,
        });
      },
      { onSuccess: () => invalidatePlayers() },
    );

  const getPlayer = async () => {
    const tourId = ref();
    const hasTeam = ref<boolean | null>();
    const page = ref<number>();
    const searchtoken = ref<string>();
    const { data, pending, error, refresh, status, execute } =
      useManualAppQuery<PlayersPage>({
        queryKey: () =>
          appKeys.tournaments.players({
            tourId: tourId.value,
            hasTeam: hasTeam.value,
            page: page.value,
            searchToken: searchtoken.value,
          }),
        queryFn: () =>
          $api(`/tournaments/${tourId.value}/players`, {
            query: {
              HasTeam: hasTeam.value,
              PageNumber: page.value,
              SearchToken: searchtoken.value,
            },
          }),
      });
    const fetchREQ = async (
      tour_id: string,
      has_team: boolean | null = null,
      _page: number = 1,
      _searchtoken: string = "",
    ) => {
      tourId.value = tour_id;
      hasTeam.value = has_team;
      page.value = _page;
      searchtoken.value = _searchtoken;
      await execute();
    };
    return { data, pending, error, refresh, status, fetchREQ };
  };

  const deletePlayer = () =>
    useTournamentMutation(
      async (tour_id: string, player_id: string) => {
        await $api(`/tournaments/${tour_id}/players/${player_id}`, {
          method: "delete",
        });
      },
      { onSuccess: () => invalidatePlayers() },
    );

  const updatePlayer = () =>
    useTournamentMutation(
      async (tour_id: string, player_id: string, new_player: IPlayerCreate) => {
        await $api(`/tournaments/${tour_id}/players/${player_id}`, {
          method: "put",
          body: new_player,
        });
      },
      { onSuccess: () => invalidatePlayers() },
    );

  return { addPlayer, getPlayer, deletePlayer, updatePlayer };
};
