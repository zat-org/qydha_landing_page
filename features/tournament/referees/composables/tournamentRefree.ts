import type { IRefre } from "~/features/tournament/models/Refre";
import { useAppQuery } from "~/composables/query/useAppQuery";
import { invalidateAppQueries } from "~/composables/query/queryClient";
import { appKeys } from "~/composables/queryKeys";
import { useTournamentMutation } from "~/features/tournament/shared/composables/useTournamentMutation";

export const useTournamentRefree = () => {
  const { $api } = useNuxtApp();

  const getTournamentRefree = (
    tour_id: string,
    place_id: MaybeRefOrGetter<string>,
  ) => {
    return useAppQuery<IRefre[]>({
      queryKey: () =>
        appKeys.tournaments.referees(tour_id, toValue(place_id) || "none"),
      queryFn: () => {
        const pid = toValue(place_id);
        if (!pid) {
          return Promise.resolve({ data: [] as IRefre[] });
        }
        return $api(`/tournaments/${tour_id}/places/${pid}/referees`);
      },
    });
  };

  const addTourRefree = () =>
    useTournamentMutation(
      async (
        _tour_id: string,
        _place_id: string,
        refree: { username: string },
      ) => {
        await $api(`/tournaments/${_tour_id}/places/${_place_id}/referees`, {
          method: "post",
          body: refree,
        });
      },
      {
        onSuccess: (_data, [_tour_id, _place_id]) =>
          invalidateAppQueries(
            appKeys.tournaments.referees(_tour_id, _place_id),
          ),
      },
    );

  const deleteTourRefree = () =>
    useTournamentMutation(
      async (_tour_id: string, _place_id: string, _refree_id: string) => {
        await $api(
          `/tournaments/${_tour_id}/places/${_place_id}/referees/${_refree_id}`,
          {
            method: "delete",
          },
        );
      },
      {
        onSuccess: (_data, [_tour_id, _place_id]) =>
          invalidateAppQueries(
            appKeys.tournaments.referees(_tour_id, _place_id),
          ),
      },
    );

  return { getTournamentRefree, addTourRefree, deleteTourRefree };
};
