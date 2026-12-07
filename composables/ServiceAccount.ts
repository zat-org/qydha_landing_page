import type {
  IServiceAccount,
  IServiceAccountCreate,
} from "~/models/serviceAccount";
import { useAppQuery } from "~/composables/query/useAppQuery";
import { useAppMutationRequest } from "~/composables/query/useAppMutation";
import { useAppOnDemandQuery } from "~/composables/query/useAppOnDemandQuery";
import { safeMutate } from "~/composables/query/safeMutate";
import { invalidateAppQueries } from "~/composables/query/queryClient";
import { appKeys } from "~/composables/queryKeys";

type ServiceAccountsPayload = {
  accounts: {
    items: IServiceAccount[];
    currentPage: number;
    totalPages: number;
    pageSize: number;
    totalCount: number;
    haPrevious: boolean;
    hasNext: boolean;
  };
};

export const useServiceAccount = () => {
  const { $api } = useNuxtApp();

  const onAccountsChanged = () => invalidateAppQueries(appKeys.serviceAccounts);

  const addServiceAccount = () => {
    const { pending, status, error, fetchREQ } = useAppMutationRequest(
      async (newServiceAccount: IServiceAccountCreate) => {
        await $api("/service-account", {
          method: "post",
          body: newServiceAccount,
        });
      },
      { onSuccess: onAccountsChanged },
    );

    return { pending, status, error, fetchREQ: safeMutate(fetchREQ) };
  };

  const getServiceAccounts = async () => {
    const pageNumber = ref<number>(1);
    const pageSize = ref<number>(10);

    const { data, pending, error, refresh, status, load } =
      useAppOnDemandQuery<ServiceAccountsPayload>({
        queryKey: computed(() => [
          ...appKeys.serviceAccounts,
          "list",
          pageNumber.value,
          pageSize.value,
        ]),
        queryFn: () =>
          $api("/service-account", {
            params: {
              PageNumber: pageNumber.value,
              PageSize: pageSize.value,
            },
          }),
      });

    const fetchREQ = async (
      newPageNumber: number = 1,
      newPageSize: number = 10,
    ) => {
      pageNumber.value = newPageNumber;
      pageSize.value = newPageSize;
      await load();
    };

    return { data, pending, error, refresh, status, fetchREQ };
  };

  const deleteServiceAccount = () => {
    const { pending, status, error, fetchREQ } = useAppMutationRequest(
      async (_id: string) => {
        await $api(`/service-account/${_id}`, { method: "delete" });
      },
      { onSuccess: onAccountsChanged },
    );

    return { pending, status, error, fetchREQ: safeMutate(fetchREQ) };
  };

  const updateServiceAccount = () => {
    const { pending, status, error, fetchREQ } = useAppMutationRequest(
      async (vars: {
        id: string;
        newServiceAccount: IServiceAccountCreate;
      }) => {
        await $api(`/service-account/${vars.id}`, {
          method: "put",
          body: vars.newServiceAccount,
        });
      },
      { onSuccess: onAccountsChanged },
    );
    const run = safeMutate(fetchREQ);

    return {
      pending,
      status,
      error,
      fetchREQ: (_id: string, newServiceAccount: IServiceAccountCreate) =>
        run({ id: _id, newServiceAccount }),
    };
  };

  const getAccountToken = async () => {
    const serviceAccountId = ref<string>();
    const { data, pending, error, refresh, status, load } =
      useAppOnDemandQuery<{ token: string }>({
        queryKey: computed(() =>
          appKeys.getAccountToken(serviceAccountId.value ?? ""),
        ),
        queryFn: () => $api(`/service-account/${serviceAccountId.value}/token`),
      });

    const fetchREQ = async (_id: string) => {
      serviceAccountId.value = _id;
      await load();
    };

    return { data, pending, error, refresh, status, fetchREQ };
  };

  const getPermissions = async () => {
    const { data, pending, error, refresh } = useAppQuery<{
      permissions: string[];
    }>({
      queryKey: appKeys.getPermissions,
      queryFn: () => $api("/service-account/permissions/"),
    });

    return { data, pending, error, refresh };
  };

  return {
    addServiceAccount,
    getServiceAccounts,
    deleteServiceAccount,
    updateServiceAccount,
    getAccountToken,
    getPermissions,
  };
};
