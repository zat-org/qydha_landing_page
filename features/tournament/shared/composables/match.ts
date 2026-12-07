import type { Match } from "~/features/tournament/models/group";
import type {
  IMatchUpdate,
  IUpdateChoicesForMatch,
} from "~/features/tournament/models/match";
import type { IMatchData, IMathStat } from "~/features/tournament/models/MatchStat";
import { useAppQuery } from "~/composables/query/useAppQuery";
import { useAppMutation } from "~/composables/query/useAppMutation";
import { invalidateAppQueries } from "~/composables/query/queryClient";
import { appKeys } from "~/composables/queryKeys";
import { useManualAppQuery } from "~/features/tournament/shared/composables/useManualAppQuery";
import { useTournamentMutation } from "~/features/tournament/shared/composables/useTournamentMutation";
import { roundsGroupDetailsKey } from "~/features/tournament/shared/tournamentQueryInvalidation";

export const useMatch = () => {
  const { $qaydhaapi, $api } = useNuxtApp();

  const getMatchData = () => {
    const game_id = ref("");
    const { data, pending, error, refresh, status, execute } =
      useManualAppQuery<{
        state: IMatchData;
        statistics: IMathStat;
      }>({
        queryKey: () => appKeys.match("getMatchData", game_id.value || "pending"),
        queryFn: () => $qaydhaapi(`baloot-games/${game_id.value}/data`),
      });
    const fetchREQ = async (_game_id: string) => {
      game_id.value = _game_id;
      await execute();
    };
    return { data, pending, error, refresh, status, fetchREQ };
  };

  const getMatchStatstics = () => {
    const game_id = ref("");
    const { data, pending, error, refresh, status, execute } =
      useManualAppQuery<IMathStat>({
        queryKey: () =>
          appKeys.match("getMatchStatstics", game_id.value || "pending"),
        queryFn: () => $qaydhaapi(`baloot-games/${game_id.value}/statistics`),
      });
    const fetchREQ = async (_game_id: string) => {
      game_id.value = _game_id;
      await execute();
    };
    return { data, pending, error, refresh, status, fetchREQ };
  };

  const getUpdateChoicesForMatch = (tour_id: string, match_id: string) => {
    return useAppQuery<IUpdateChoicesForMatch>({
      queryKey: () =>
        appKeys.match("getUpdateChoicesForMatch", tour_id, match_id),
      queryFn: () =>
        $api(`/tournaments/${tour_id}/matches/${match_id}/update-choices`),
    });
  };

  const updateMatch = () =>
    useTournamentMutation(
      async (_tour_id: string, _match_id: string, _data: IMatchUpdate) =>
        await $api<{ message: string; data: Match }>(
          `tournaments/${_tour_id}/matches/${_match_id}`,
          {
            body: _data,
            method: "PUT",
          },
        ),
      {
        onSuccess: async (res, [_tour_id]) => {
          if (res?.data?.groupId) {
            await invalidateAppQueries(
              roundsGroupDetailsKey(_tour_id, res.data.groupId),
            );
          }
        },
      },
    );

  const updateMatchState = () => {
    const { pending, status, error, execute } = useAppMutation();
    const body = reactive<
      {
        id: number;
        eventName: string;
        triggeredAt: Date | string;
        WithdrawSide?: string;
      }[]
    >([
      {
        id: 1,
        eventName: "",
        triggeredAt: new Date().toISOString(),
      },
    ]);

    const fetchRestREQ = async (_qydha_id: string) => {
      await execute(async () => {
        body[0]!.eventName = "ResetGameEvent";
        await $api(`/baloot-games/${_qydha_id}/events`, {
          method: "POST",
          body,
        });
      });
    };

    const fetchWithdrawREQ = async (
      _qydha_id: string,
      _withdraw_side: string,
    ) => {
      await execute(async () => {
        body[0]!.WithdrawSide = _withdraw_side;
        body[0]!.eventName = "WithdrawGameEvent";
        await $api(`/baloot-games/${_qydha_id}/events`, {
          method: "POST",
          body,
        });
      });
    };
    return { pending, status, error, fetchRestREQ, fetchWithdrawREQ };
  };

  const invalidateMatchGame = (gameId: string) =>
    Promise.all([
      invalidateAppQueries(appKeys.match("getMatchData", gameId)),
      invalidateAppQueries(appKeys.match("getMatchStatstics", gameId)),
    ]);

  const MatchWithdraw = () =>
    useTournamentMutation(
      async (_GameId: string, _withdrawSide: "Us" | "Them" | "All") => {
        await $api(`/baloot-games/${_GameId}/withdraw`, {
          method: "POST",
          body: { withdrawSide: _withdrawSide },
        });
      },
      { onSuccess: (_data, [gameId]) => invalidateMatchGame(gameId) },
    );

  const MatchReset = () =>
    useTournamentMutation(
      async (_GameId: string) => {
        await $api(`/baloot-games/${_GameId}/reset`, { method: "POST" });
      },
      { onSuccess: (_data, [gameId]) => invalidateMatchGame(gameId) },
    );

  const MatchBack = () =>
    useTournamentMutation(
      async (_GameId: string) => {
        await $api(`/baloot-games/${_GameId}/back`, { method: "POST" });
      },
      { onSuccess: (_data, [gameId]) => invalidateMatchGame(gameId) },
    );

  return {
    getMatchData,
    getMatchStatstics,
    updateMatch,
    updateMatchState,
    getUpdateChoicesForMatch,
    MatchWithdraw,
    MatchReset,
    MatchBack,
  };
};
