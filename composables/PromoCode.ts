import type { IPromoCode, IPromoCodeCreate } from "~/models/PromoCode";
import { useAppMutationRequest } from "~/composables/query/useAppMutation";
import { useAppOnDemandQuery } from "~/composables/query/useAppOnDemandQuery";
import { safeMutate } from "~/composables/query/safeMutate";
import { invalidateAppQueries } from "~/composables/query/queryClient";
import { appKeys } from "~/composables/queryKeys";

type PromoCodesPage = {
  currentPage: number;
  items: IPromoCode[];
  hasNext: boolean;
  hasPrevious: boolean;
  pageSize: number;
  totalCount: number;
  totalPages: number;
};

export const usePromoCode = () => {
  const { $api } = useNuxtApp();

  const getPromoCodes = async () => {
    const page = ref("1");
    const { data, pending, error, refresh, status, load } =
      useAppOnDemandQuery<PromoCodesPage>({
        queryKey: computed(() => [...appKeys.promoCodes, page.value]),
        queryFn: () =>
          $api("/promo-codes", { query: { PageNumber: page.value } }),
      });

    const fetchREQ = async (page_number: string = "1") => {
      page.value = page_number;
      await load();
    };

    return { data, pending, error, refresh, status, fetchREQ };
  };

  const addPromoCodes = () => {
    const { pending, status, error, fetchREQ } = useAppMutationRequest(
      async (new_code: IPromoCodeCreate) => {
        await $api("/promo-codes", { method: "POST", body: new_code });
      },
      { onSuccess: () => invalidateAppQueries(appKeys.promoCodes) },
    );

    return { pending, status, error, fetchREQ: safeMutate(fetchREQ) };
  };

  return { getPromoCodes, addPromoCodes };
};
