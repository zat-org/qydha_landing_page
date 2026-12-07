import type {
  StageLevelGameSettings,
  UpdateLevelGameSettingsBody,
} from "~/features/tournament/models/tournamentRound";
import { invalidateAppQueries } from "~/composables/query/queryClient";
import { appKeys } from "~/composables/queryKeys";
import { useManualAppQuery } from "~/features/tournament/shared/composables/useManualAppQuery";
import { useTournamentMutation } from "~/features/tournament/shared/composables/useTournamentMutation";

export function useStageLevelGameSettings() {
  const { $api } = useNuxtApp();

  const getLevelsGameSettings = () => {
    const tournamentId = ref("");
    const stageId = ref("");
    const { data, pending, error, refresh, status, execute } =
      useManualAppQuery<StageLevelGameSettings[]>({
        queryKey: () =>
          appKeys.match(
            "stageLevelsGameSettings",
            tournamentId.value,
            stageId.value,
          ),
        queryFn: () =>
          $api(
            `/tournaments/${tournamentId.value}/stages/${stageId.value}/levels/game-settings`,
          ),
      });

    const fetchREQ = async (_tournamentId: string, _stageId: string) => {
      tournamentId.value = _tournamentId;
      stageId.value = _stageId;
      await execute();
    };

    return { data, pending, error, refresh, status, fetchREQ };
  };

  const updateLevelGameSettings = () =>
    useTournamentMutation(
      async (
        _tournamentId: string,
        _stageId: string,
        level: number,
        body: UpdateLevelGameSettingsBody,
      ) => {
        await $api(
          `/tournaments/${_tournamentId}/stages/${_stageId}/levels/${level}/game-settings`,
          { method: "put", body },
        );
      },
      {
        onSuccess: () =>
          invalidateAppQueries(appKeys.match("stageLevelsGameSettings")),
      },
    );

  return {
    getLevelsGameSettings,
    updateLevelGameSettings,
  };
}
