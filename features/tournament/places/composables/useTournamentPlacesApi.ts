import type {
  CreateTournamentPlaceDto,
  GetTournamentPlace,
} from "~/features/tournament/models/place";
import { useAppQuery } from "~/composables/query/useAppQuery";
import { invalidateAppQueries } from "~/composables/query/queryClient";
import { appKeys } from "~/composables/queryKeys";
import { useTournamentMutation } from "~/features/tournament/shared/composables/useTournamentMutation";

async function refreshPlaceRelated(tour_id: string) {
  await Promise.all([
    invalidateAppQueries(appKeys.tournaments.places(tour_id)),
    invalidateAppQueries(appKeys.tournaments.detail(tour_id)),
  ]);
}

export const useTournamentPlacesApi = () => {
  const { $api } = useNuxtApp();

  const getPlaces = (
    tour_id: string,
    options?: { enabled?: MaybeRefOrGetter<boolean> },
  ) => {
    return useAppQuery<GetTournamentPlace[]>({
      queryKey: () => appKeys.tournaments.places(tour_id),
      queryFn: () => $api(`/tournaments/${tour_id}/places`),
      enabled: () => toValue(options?.enabled ?? true),
    });
  };

  const addPlace = () => {
    const mutation = useTournamentMutation(
      async (tour_id: string, body: CreateTournamentPlaceDto) => {
        await $api(`/tournaments/${tour_id}/places`, {
          method: "post",
          body,
          headers: {
            "Content-Type": "application/json",
          },
        });
      },
      { onSuccess: (_data, [tour_id]) => refreshPlaceRelated(tour_id) },
    );

    const fetchREQ = async (
      tour_id: string,
      body: CreateTournamentPlaceDto,
    ) => {
      if (!tour_id) {
        throw new Error("Tournament ID is required");
      }
      await mutation.fetchREQ(tour_id, body);
    };

    const { pending, status, error } = mutation;
    return { pending, status, error, fetchREQ };
  };

  const updatePlace = () => {
    const mutation = useTournamentMutation(
      async (
        tour_id: string,
        place_id: string,
        body: CreateTournamentPlaceDto,
      ) => {
        await $api(`/tournaments/${tour_id}/places/${place_id}`, {
          method: "put",
          body,
          headers: {
            "Content-Type": "application/json",
          },
        });
      },
      { onSuccess: (_data, [tour_id]) => refreshPlaceRelated(tour_id) },
    );

    const fetchREQ = async (
      tour_id: string,
      place_id: string,
      body: CreateTournamentPlaceDto,
    ) => {
      if (!tour_id || !place_id) {
        throw new Error("Tournament ID and Place ID are required");
      }
      await mutation.fetchREQ(tour_id, place_id, body);
    };

    const { pending, status, error } = mutation;
    return { pending, status, error, fetchREQ };
  };

  const deletePlace = () =>
    useTournamentMutation(
      async (tour_id: string, place_id: string) => {
        await $api(`/tournaments/${tour_id}/places/${place_id}`, {
          method: "delete",
        });
      },
      { onSuccess: (_data, [tour_id]) => refreshPlaceRelated(tour_id) },
    );

  return { getPlaces, addPlace, updatePlace, deletePlace };
};
