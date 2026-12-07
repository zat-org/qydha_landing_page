import type { UpdateJoinRequestSeetingsBody } from "~/features/tournament/models/tournament";
import { useTournamentMutation } from "~/features/tournament/shared/composables/useTournamentMutation";
import { invalidateTournamentDetail } from "~/features/tournament/shared/tournamentQueryInvalidation";

export function useUpdateJoinRequestSettings() {
  const { $api } = useNuxtApp();

  return useTournamentMutation(
    async (tournamentId: string, body: UpdateJoinRequestSeetingsBody) => {
      await $api(`/tournaments/${tournamentId}/add-players-by-qydha`, {
        method: "PUT",
        body,
      });
    },
    {
      onSuccess: (_data, [tournamentId]) =>
        invalidateTournamentDetail(tournamentId),
    },
  );
}
