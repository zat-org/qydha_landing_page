import { useTournamentMutation } from "~/features/tournament/shared/composables/useTournamentMutation";
import { invalidateTournamentDetail } from "~/features/tournament/shared/tournamentQueryInvalidation";

export function useStartFinalGroupTournament(tournamentId: string) {
  const { $api } = useNuxtApp();

  return useTournamentMutation(
    async () => {
      await $api(`/tournaments/${tournamentId}/start-final-group-matches`, {
        method: "POST",
      });
    },
    { onSuccess: () => invalidateTournamentDetail(tournamentId) },
  );
}
