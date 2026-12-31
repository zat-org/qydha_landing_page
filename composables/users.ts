import type { ISingleUser, User } from "~/models/user";
import { useAppQuery } from "~/composables/query/useAppQuery";
import { useAppMutationRequest } from "~/composables/query/useAppMutation";
import { useAppOnDemandQuery } from "~/composables/query/useAppOnDemandQuery";
import { safeMutate } from "~/composables/query/safeMutate";
import { appKeys } from "~/composables/queryKeys";

const UserRoleLable: Record<string, string> = {
  User: "مستخدم",
  Streamer: "استريمر",
  StaffAdmin: "استف",
  Organizer: "منظم بطوله",
  SuperAdmin: "ادمن",
};
const UserRoleColor: Record<string, string> = {
  User: "neutral",
  Streamer: "error",
  StaffAdmin: "success",
  Organizer: "warning",
  SuperAdmin: "primary",
};

type UsersPage = {
  currentPage: number;
  hasNext: boolean;
  hasPrevious: boolean;
  items: User[];
  pageSize: number;
  totalCount: number;
  totalPages: number;
};

export type UsersOrderBy = "Username" | "SubscriptionDays";
export type UsersOrderDirection = "ASC" | "DESC";

export const useUsers = () => {
  const { $api } = useNuxtApp();

  const getAllUsers = async () => {
    const searchtoken = ref();
    const pageNumber = ref();
    const exactSearch = ref(false);
    const roleFilter = ref();
    const orderBy = ref<UsersOrderBy | undefined>();
    const orderDirection = ref<UsersOrderDirection | undefined>();

    const { data, pending, error, refresh, status, load } =
      useAppOnDemandQuery<UsersPage>({
        queryKey: computed(() =>
          appKeys.getAllUsers({
            searchToken: searchtoken.value,
            pageNumber: pageNumber.value,
            exactSearch: exactSearch.value,
            role: roleFilter.value,
            orderBy: orderBy.value,
            orderDirection: orderDirection.value,
          }),
        ),
        queryFn: () =>
          $api("/users", {
            params: {
              SearchToken: searchtoken.value,
              pageNumber: pageNumber.value,
              Matching: exactSearch.value ? "Exact" : "Like",
              Role: roleFilter.value,
              ...(orderBy.value
                ? {
                    OrderBy: orderBy.value,
                    OrderDirection: orderDirection.value ?? "ASC",
                  }
                : {}),
            },
          }),
      });

    const fetchREQ = async (
      search_token: string,
      _pageNumber?: number,
      _exactSearch: boolean = false,
      _roleFilter: string = "User",
      _orderBy?: UsersOrderBy | null,
      _orderDirection?: UsersOrderDirection | null,
    ) => {
      searchtoken.value = search_token;
      if (_pageNumber) {
        pageNumber.value = _pageNumber;
      }
      exactSearch.value = _exactSearch;
      roleFilter.value = _roleFilter;
      orderBy.value = _orderBy || undefined;
      orderDirection.value = _orderBy
        ? _orderDirection === "DESC"
          ? "DESC"
          : "ASC"
        : undefined;
      await load();
    };

    return { data, pending, error, refresh, status, fetchREQ };
  };

  const updateUser = () => {
    const { pending, status, error, fetchREQ } = useAppMutationRequest(
      async (vars: { userId: string; roles: string[] }) => {
        await $api(`/users/${vars.userId}/roles`, {
          method: "patch",
          body: { roles: vars.roles },
        });
      },
    );
    const run = safeMutate(fetchREQ);

    return {
      pending,
      status,
      error,
      fetchREQ: (_user_id: string, roles: string[]) =>
        run({ userId: _user_id, roles }),
    };
  };

  const getSingleUser = async () => {
    const user_id = ref<string>();
    const { data, pending, error, refresh, status, load } =
      useAppOnDemandQuery<ISingleUser>({
        queryKey: computed(() => appKeys.getSingleUser(user_id.value ?? "")),
        queryFn: () => $api(`/users/${user_id.value}`),
      });

    const fetchREQ = async (id: string) => {
      user_id.value = id;
      await load();
    };

    return { data, pending, error, refresh, status, fetchREQ };
  };

  const getUsersRoles = async () => {
    const { data, pending, error, refresh, status } = useAppQuery({
      queryKey: appKeys.getUserRoles,
      queryFn: () => $api(`/users/roles/`),
    });
    return { data, pending, error, refresh, status };
  };

  const getUserRoleLabel = (role: string) => {
    return UserRoleLable[role];
  };
  const getUserRoleColor = (role: string) => {
    return UserRoleColor[role];
  };

  return {
    getAllUsers,
    updateUser,
    getSingleUser,
    getUsersRoles,
    getUserRoleLabel,
    getUserRoleColor,
  };
};
