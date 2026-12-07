import type { InfluncerCode, InfluncerCodeCreate } from "~/models/influncerCode";
import { useAppMutationRequest } from "~/composables/query/useAppMutation";
import { useAppOnDemandQuery } from "~/composables/query/useAppOnDemandQuery";
import { safeMutate } from "~/composables/query/safeMutate";
import { invalidateAppQueries } from "~/composables/query/queryClient";
import { appKeys } from "~/composables/queryKeys";

export const useInfluncerCode = () => {
  const { $api } = useNuxtApp();

  const addInfCode = () => {
    const { pending, status, error, fetchREQ } = useAppMutationRequest(
      async (new_code: InfluncerCodeCreate) => {
        await $api("/influencer-codes", { method: "post", body: new_code });
      },
      { onSuccess: () => invalidateAppQueries(appKeys.influencerCodes) },
    );

    return { pending, status, error, fetchREQ: safeMutate(fetchREQ) };
  };

  const getinfluncerCodes = async () => {
    const page = ref(1);
    const { data, pending, error, refresh, status, load } =
      useAppOnDemandQuery<{
        items: InfluncerCode[];
        currentPage: number;
        totalCount: number;
      }>({
        queryKey: computed(() => [...appKeys.influencerCodes, page.value]),
        queryFn: () =>
          $api("/influencer-codes", { query: { pageNumber: page.value } }),
      });

    const fetchREQ = async (_page: number = 1) => {
      page.value = _page;
      await load();
    };

    return { data, pending, error, refresh, fetchREQ, status };
  };

  return { addInfCode, getinfluncerCodes };
};
