import { useTournamentMutation } from "~/features/tournament/shared/composables/useTournamentMutation";
import { invalidateTournamentDetail } from "~/features/tournament/shared/tournamentQueryInvalidation";

export function useFinishTournament() {
  const { $api } = useNuxtApp();

  return useTournamentMutation(
    async (tournamentId: string) => {
      await $api(`/tournaments/${tournamentId}/finish`, { method: "POST" });
    },
    {
      onSuccess: (_data, [tournamentId]) =>
        invalidateTournamentDetail(tournamentId),
    },
  );
}
