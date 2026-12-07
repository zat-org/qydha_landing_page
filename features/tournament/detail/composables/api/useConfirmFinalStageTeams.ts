import { useTournamentMutation } from "~/features/tournament/shared/composables/useTournamentMutation";
import { invalidateTournamentOverview } from "~/features/tournament/shared/tournamentQueryInvalidation";

export function useConfirmFinalStageTeams() {
  const { $api } = useNuxtApp();

  return useTournamentMutation(
    async (tournamentId: string) => {
      await $api(`/tournaments/${tournamentId}/confirm-final-stage-teams`, {
        method: "POST",
      });
    },
    {
      onSuccess: (_data, [tournamentId]) =>
        invalidateTournamentOverview(tournamentId),
    },
  );
}
