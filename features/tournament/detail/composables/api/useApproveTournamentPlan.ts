import { useTournamentMutation } from "~/features/tournament/shared/composables/useTournamentMutation";
import { invalidateTournamentDetail } from "~/features/tournament/shared/tournamentQueryInvalidation";

export function useApproveTournamentPlan() {
  const { $api } = useNuxtApp();

  return useTournamentMutation(
    async (tournamentId: string) => {
      await $api(`/tournaments/${tournamentId}/confirm-final-group-bracket`, {
        method: "POST",
      });
    },
    {
      onSuccess: (_data, [tournamentId]) =>
        invalidateTournamentDetail(tournamentId),
    },
  );
}
