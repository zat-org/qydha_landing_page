import { useTournamentMutation } from "~/features/tournament/shared/composables/useTournamentMutation";
import { invalidateTournamentOverview } from "~/features/tournament/shared/tournamentQueryInvalidation";

export function useSetupTournament(tournamentId: string) {
  const toast = useToast();
  const { $api } = useNuxtApp();

  return useTournamentMutation(
    async () => {
      await $api(`/tournaments/${tournamentId}/setup-stages`, {
        method: "POST",
      });
    },
    {
      onSuccess: async () => {
        await invalidateTournamentOverview(tournamentId);
        toast.add({
          title: "تم بدء تنظيم البطولة",
          description: "تم بدء تنظيم مراحل ومجموعات البطولة بنجاح",
          color: "success",
        });
      },
    },
  );
}
