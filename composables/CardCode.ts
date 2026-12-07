import type { CardGroupI } from "~/models/CardCode";
import { useAppQuery } from "~/composables/query/useAppQuery";
import { useAppMutationRequest } from "~/composables/query/useAppMutation";
import { safeMutate } from "~/composables/query/safeMutate";
import { invalidateAppQueries } from "~/composables/query/queryClient";
import { appKeys } from "~/composables/queryKeys";

type CardGroupsPage = {
  currentPage: number;
  hasNext: boolean;
  hasPrevious: boolean;
  items: CardGroupI[];
  pageSize: number;
  totalCount: number;
  totalPages: number;
};

export const useCardCode = () => {
  const { $api } = useNuxtApp();

  const getCardCodeGroups = async () => {
    const currentPage = ref(1);

    const { data, pending, error, refresh } = useAppQuery<CardGroupsPage>({
      queryKey: computed(() => [...appKeys.groupCodes, currentPage.value]),
      queryFn: () =>
        $api("/card-codes/groups", {
          query: {
            pageNumber: currentPage.value,
            pageSize: 9,
          },
        }),
    });

    return { data, pending, error, refresh, currentPage };
  };

  const deleteCardCodeGroup = () => {
    const { pending, status, error, fetchREQ } = useAppMutationRequest(
      async (groupId: string) => {
        await $api(`/card-codes/groups/${groupId}`, { method: "DELETE" });
      },
      { onSuccess: () => invalidateAppQueries(appKeys.groupCodes) },
    );

    return { pending, status, error, fetchREQ: safeMutate(fetchREQ) };
  };

  const updateCardCode = () => {
    const { pending, status, error, fetchREQ } = useAppMutationRequest(
      async (vars: {
        code: string;
        updateData: { numberOfDays: number; expireAt: string };
      }) => {
        await $api(`/card-codes/groups/${vars.code}`, {
          method: "PUT",
          body: vars.updateData,
        });
      },
      { onSuccess: () => invalidateAppQueries(appKeys.groupCodes) },
    );
    const run = safeMutate(fetchREQ);

    return {
      pending,
      status,
      error,
      fetchREQ: (
        code: string,
        updateData: { numberOfDays: number; expireAt: string },
      ) => run({ code, updateData }),
    };
  };

  const createCardCodeGroup = () => {
    const { pending, status, error, fetchREQ } = useAppMutationRequest(
      async (formData: {
        groupCode: string;
        numberOfDays: number;
        expireAt: string;
        codesCount: number;
      }) => {
        await $api("/card-codes", {
          method: "POST",
          body: formData,
        });
      },
      { onSuccess: () => invalidateAppQueries(appKeys.groupCodes) },
    );

    return { pending, status, error, fetchREQ: safeMutate(fetchREQ) };
  };

  return {
    getCardCodeGroups,
    deleteCardCodeGroup,
    updateCardCode,
    createCardCodeGroup,
  };
};
