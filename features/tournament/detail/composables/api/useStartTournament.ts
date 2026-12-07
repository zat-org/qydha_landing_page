import { useTournamentMutation } from "~/features/tournament/shared/composables/useTournamentMutation";
import { invalidateTournamentOverview } from "~/features/tournament/shared/tournamentQueryInvalidation";

export function useStartTournament(tournamentId: string) {
  const { $api } = useNuxtApp();

  return useTournamentMutation(
    async () => {
      await $api(`/tournaments/${tournamentId}/start`, { method: "POST" });
    },
    {
      onSuccess: () => invalidateTournamentOverview(tournamentId),
    },
  );
}
