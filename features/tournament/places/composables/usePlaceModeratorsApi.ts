import type {
  PlaceModerator,
  PlaceModeratorCreate,
} from "~/features/tournament/models/placeModerator";
import { useAppQuery } from "~/composables/query/useAppQuery";
import { invalidateAppQueries } from "~/composables/query/queryClient";
import { appKeys } from "~/composables/queryKeys";
import { useTournamentMutation } from "~/features/tournament/shared/composables/useTournamentMutation";

export const usePlaceModeratorsApi = () => {
  const { $api } = useNuxtApp();

  const getPlaceModerators = (
    tour_id: string,
    place_id: MaybeRefOrGetter<string>,
  ) => {
    return useAppQuery<PlaceModerator[]>({
      queryKey: () =>
        appKeys.tournaments.placeModerators(
          tour_id,
          toValue(place_id) || "none",
        ),
      queryFn: () => {
        const pid = toValue(place_id);
        if (!pid) {
          return Promise.resolve({ data: [] as PlaceModerator[] });
        }
        return $api(`/tournaments/${tour_id}/places/${pid}/moderators`);
      },
    });
  };

  const addPlaceModerator = () =>
    useTournamentMutation(
      async (
        _tour_id: string,
        _place_id: string,
        body: PlaceModeratorCreate,
      ) => {
        await $api(`/tournaments/${_tour_id}/places/${_place_id}/moderators`, {
          method: "post",
          body,
        });
      },
      {
        onSuccess: (_data, [_tour_id, _place_id]) =>
          invalidateAppQueries(
            appKeys.tournaments.placeModerators(_tour_id, _place_id),
          ),
      },
    );

  const deletePlaceModerator = () =>
    useTournamentMutation(
      async (_tour_id: string, _place_id: string, moderator_id: string) => {
        await $api(
          `/tournaments/${_tour_id}/places/${_place_id}/moderators/${moderator_id}`,
          {
            method: "delete",
          },
        );
      },
      {
        onSuccess: (_data, [_tour_id, _place_id]) =>
          invalidateAppQueries(
            appKeys.tournaments.placeModerators(_tour_id, _place_id),
          ),
      },
    );

  return { getPlaceModerators, addPlaceModerator, deletePlaceModerator };
};
