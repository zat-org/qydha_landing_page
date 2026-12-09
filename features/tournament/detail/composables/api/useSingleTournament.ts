import type { DetailTournament } from "~/features/tournament/models/tournament";
import { appKeys } from "~/composables/queryKeys";
import { useManualAppQuery } from "~/features/tournament/shared/composables/useManualAppQuery";
import { useMyAuthStore } from "~/store/Auth";

export function useSingleTournament() {
  const { $api } = useNuxtApp();
  const authStore = useMyAuthStore();

  const getSingelTournament = (
    tournamentId: string,
    options?: { immediate?: boolean },
  ) => {
    const query = useManualAppQuery<DetailTournament>({
      queryKey: () => appKeys.tournaments.detail(tournamentId),
      queryFn: () => $api(`/tournaments/${tournamentId}/dashboard`),
      immediate: options?.immediate ?? true,
    });

    watch(
      query.data,
      (tour) => {
        if (tour) authStore.setTournamentAccess(tournamentId, tour.requesterPrivilege);
      },
      { immediate: true },
    );

    return query;
  };

  return { getSingelTournament };
}
