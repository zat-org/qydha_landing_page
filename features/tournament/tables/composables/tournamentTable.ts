import type { ITable, ITableCreate } from "~/features/tournament/models/Table";
import { useAppQuery } from "~/composables/query/useAppQuery";
import { invalidateAppQueries } from "~/composables/query/queryClient";
import { appKeys } from "~/composables/queryKeys";
import { useTournamentMutation } from "~/features/tournament/shared/composables/useTournamentMutation";

async function refreshTablesAndPlaces(tour_id: string, place_id: string) {
  await Promise.all([
    invalidateAppQueries(appKeys.tournaments.tables(tour_id, place_id)),
    invalidateAppQueries(appKeys.tournaments.places(tour_id)),
  ]);
}

export const useTournamentTable = () => {
  const { $api } = useNuxtApp();

  const addTable = () => {
    const mutation = useTournamentMutation(
      async (tour_id: string, place_id: string, new_table: ITableCreate) => {
        await $api(`tournaments/${tour_id}/places/${place_id}/tables`, {
          method: "post",
          body: new_table,
          headers: {
            "Content-Type": "application/json",
          },
        });
      },
      {
        onSuccess: (_data, [tour_id, place_id]) =>
          refreshTablesAndPlaces(tour_id, place_id),
      },
    );

    const fetchREQ = async (
      tour_id: string,
      place_id: string,
      new_table: ITableCreate,
    ) => {
      if (!tour_id || !place_id) {
        throw new Error("Tournament ID and Place ID are required");
      }
      await mutation.fetchREQ(tour_id, place_id, new_table);
    };

    const { pending, status, error } = mutation;
    return { pending, status, error, fetchREQ };
  };

  const getTable = (
    tour_id: string,
    place_id: MaybeRefOrGetter<string>,
    options?: { enabled?: MaybeRefOrGetter<boolean> },
  ) => {
    return useAppQuery<ITable[]>({
      queryKey: () =>
        appKeys.tournaments.tables(tour_id, toValue(place_id) || "none"),
      queryFn: () => {
        const pid = toValue(place_id);
        if (!pid) {
          return Promise.resolve({ data: [] as ITable[] });
        }
        return $api(`/tournaments/${tour_id}/places/${pid}/tables`);
      },
      enabled: () => toValue(options?.enabled ?? true),
    });
  };

  const deleteTable = () =>
    useTournamentMutation(
      async (tour_id: string, place_id: string, table_id: string) => {
        await $api(
          `/tournaments/${tour_id}/places/${place_id}/tables/${table_id}`,
          {
            method: "delete",
          },
        );
      },
      {
        onSuccess: (_data, [tour_id, place_id]) =>
          refreshTablesAndPlaces(tour_id, place_id),
      },
    );

  const updateTable = () => {
    const mutation = useTournamentMutation(
      async (
        tour_id: string,
        place_id: string,
        table_id: string,
        new_table: ITableCreate,
      ) => {
        await $api(
          `/tournaments/${tour_id}/places/${place_id}/tables/${table_id}`,
          {
            method: "put",
            body: new_table,
            headers: {
              "Content-Type": "application/json",
            },
          },
        );
      },
      {
        onSuccess: (_data, [tour_id, place_id]) =>
          invalidateAppQueries(appKeys.tournaments.tables(tour_id, place_id)),
      },
    );

    const fetchREQ = async (
      tour_id: string,
      place_id: string,
      table_id: string,
      new_table: ITableCreate,
    ) => {
      if (!tour_id || !place_id || !table_id) {
        throw new Error("Tournament ID, Place ID and Table ID are required");
      }
      await mutation.fetchREQ(tour_id, place_id, table_id, new_table);
    };

    const { pending, status, error } = mutation;
    return { pending, status, error, fetchREQ };
  };

  return { addTable, getTable, deleteTable, updateTable };
};
