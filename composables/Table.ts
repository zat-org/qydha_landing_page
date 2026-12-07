import type { ITable } from "~/features/tournament/models/Table";
import { useAppOnDemandQuery } from "~/composables/query/useAppOnDemandQuery";
import { appKeys } from "~/composables/queryKeys";

export const useTable = () => {
  const { $api } = useNuxtApp();

  const getTables = async () => {
    const tour_id = ref("");
    const place_id = ref("");
    const { data, pending, error, refresh, status, load } =
      useAppOnDemandQuery<ITable[]>({
        queryKey: computed(() => [
          ...appKeys.tables,
          tour_id.value,
          place_id.value,
        ]),
        queryFn: () =>
          $api(
            `/tournaments/${tour_id.value}/places/${place_id.value}/tables`,
          ),
      });

    const fetchREQ = async (_tour_id: string, _place_id: string) => {
      tour_id.value = _tour_id;
      place_id.value = _place_id;
      await load();
    };

    return { data, pending, error, refresh, fetchREQ, status };
  };

  return { getTables };
};
