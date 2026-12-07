import { useTournamentMutation } from "~/features/tournament/shared/composables/useTournamentMutation";
import { invalidateTournamentDetail } from "~/features/tournament/shared/tournamentQueryInvalidation";

export function useUpdateShowInQydha() {
  const { $api } = useNuxtApp();

  return useTournamentMutation(
    async (tournamentId: string, showInQydha: boolean) => {
      await $api(`/tournaments/${tournamentId}/show-in-qydha`, {
        method: "PUT",
        body: { showInQydha },
      });
    },
    {
      onSuccess: (_data, [tournamentId]) =>
        invalidateTournamentDetail(tournamentId),
    },
  );
}
