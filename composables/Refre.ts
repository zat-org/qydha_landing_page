import type { IRefre } from "~/features/tournament/models/Refre";
import { useAppQuery } from "~/composables/query/useAppQuery";
import { appKeys } from "~/composables/queryKeys";

export const useRefre = () => {
  const { $api } = useNuxtApp();

  const getRefres = (tour_id: string, place_id: MaybeRefOrGetter<string>) => {
    return useAppQuery<IRefre[]>({
      queryKey: computed(() =>
        appKeys.tournaments.referees(tour_id, toValue(place_id) || "none"),
      ),
      queryFn: () => {
        const pid = toValue(place_id);
        if (!pid) {
          return Promise.resolve({ data: [] as IRefre[] });
        }
        return $api(`/tournaments/${tour_id}/places/${pid}/referees`);
      },
    });
  };

  return { getRefres };
};
