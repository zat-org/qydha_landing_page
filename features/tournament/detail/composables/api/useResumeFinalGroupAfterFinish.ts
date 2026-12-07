import { useTournamentMutation } from "~/features/tournament/shared/composables/useTournamentMutation";
import { invalidateTournamentDetail } from "~/features/tournament/shared/tournamentQueryInvalidation";

export function useResumeFinalGroupAfterFinish() {
  const { $api } = useNuxtApp();

  return useTournamentMutation(
    async (tournamentId: string) => {
      await $api(`/tournaments/${tournamentId}/resume-final-group-matches`, {
        method: "POST",
      });
    },
    {
      onSuccess: (_data, [tournamentId]) =>
        invalidateTournamentDetail(tournamentId),
    },
  );
}
