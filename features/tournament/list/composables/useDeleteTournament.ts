import { invalidateAppQueries } from "~/composables/query/queryClient";
import { appKeys } from "~/composables/queryKeys";
import { useTournamentMutation } from "~/features/tournament/shared/composables/useTournamentMutation";

export function useDeleteTournament() {
  const { $api } = useNuxtApp();

  return useTournamentMutation(
    async (tournamentId: string) => {
      await $api(`/tournaments/${tournamentId}`, { method: "DELETE" });
    },
    { onSuccess: () => invalidateAppQueries(appKeys.allTournaments) },
  );
}
