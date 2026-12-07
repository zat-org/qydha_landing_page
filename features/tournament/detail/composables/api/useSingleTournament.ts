import type { DetailTournament } from "~/features/tournament/models/tournament";
import { appKeys } from "~/composables/queryKeys";
import { useManualAppQuery } from "~/features/tournament/shared/composables/useManualAppQuery";

export function useSingleTournament() {
  const { $api } = useNuxtApp();

  const getSingelTournament = (
    tournamentId: string,
    options?: { immediate?: boolean },
  ) => {
    return useManualAppQuery<DetailTournament>({
      queryKey: () => appKeys.tournaments.detail(tournamentId),
      queryFn: () => $api(`/tournaments/${tournamentId}/dashboard`),
      immediate: options?.immediate ?? true,
    });
  };

  return { getSingelTournament };
}
