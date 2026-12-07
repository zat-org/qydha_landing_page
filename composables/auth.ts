import type { IUserData } from "~/models/user";
import { useMyAuthStore } from "~/store/Auth";
import { useAppMutation, useAppMutationRequest } from "~/composables/query/useAppMutation";
import { safeMutate } from "~/composables/query/safeMutate";
import { clearAppQueries } from "~/composables/query/queryClient";

export const useAuth = () => {
  const userStore = useMyAuthStore();
  const { user } = storeToRefs(userStore);
  const { $api } = useNuxtApp();

  const login = () => {
    const data = ref<{ data: IUserData; messgae: string } | null>(null);
    const { pending, status, error, fetchREQ } = useAppMutationRequest(
      async (_data: { username: string; password: string }) => {
        const result = await $api<{ data: IUserData; messgae: string }>(
          "/auth/qydha-plus-login",
          {
            body: {
              username: _data.username,
              password: _data.password,
            },
            method: "POST",
          },
        );
        data.value = result;
        user.value = result.data;
        navigateTo(userStore.defaultHomePath);
      },
    );
    const run = safeMutate(fetchREQ);

    const login = async (_data: { username: string; password: string }) => {
      await run(_data);
      if (status.value === "error") console.log(error.value);
    };

    return { data, pending, error, status, fetchREQ: login };
  };

  const loginWithQydha = () => {
    const data = ref<{ data: { requestId: string }; message: string } | null>(
      null,
    );
    const { pending, status, error, fetchREQ } = useAppMutationRequest(
      async (_username: string) => {
        data.value = await $api("/auth/login-with-qydha", {
          method: "POST",
          body: { username: _username },
        });
      },
    );

    return { data, pending, error, fetchREQ: safeMutate(fetchREQ), status };
  };

  const confirmLoginWithQydha = () => {
    const data = ref<{ data: IUserData; message: string } | null>(null);
    const { pending, status, error, fetchREQ } = useAppMutationRequest(
      async (vars: { requestId: string; code: string }) => {
        const result = await $api<{ data: IUserData; message: string }>(
          `/auth/login-with-qydha/${vars.requestId}/confirm`,
          {
            method: "POST",
            body: { code: vars.code },
          },
        );
        data.value = result;
        userStore.user = result.data;
        await navigateTo("/tournament");
      },
    );
    const run = safeMutate(fetchREQ);

    return {
      data,
      pending,
      error,
      status,
      fetchREQ: (_request_id: string, _code: string) =>
        run({ requestId: _request_id, code: _code }),
    };
  };

  const logout = () => {
    const { pending, status, error, execute } = useAppMutation();
    const data = ref(null);

    const fetchREQ = async () => {
      await execute(async () => {
        user.value = null;
        clearAppQueries();
        await navigateTo("/");
      });
    };

    return { data, pending, error, status, fetchREQ };
  };

  const registerConfirm = () => {
    const data = ref(null);
    const { pending, status, error, fetchREQ } = useAppMutationRequest(
      async (vars: { id: string; code: string }) => {
        data.value = await $api(`/auth/register/${vars.id}/confirm`, {
          body: { code: vars.code },
          method: "POST",
        });
      },
    );
    const run = safeMutate(fetchREQ);

    return {
      data,
      pending,
      error,
      status,
      fetchREQ: (_id: string, _code: string) => run({ id: _id, code: _code }),
    };
  };

  const register = () => {
    const data = ref<{ data: { requestId: string } } | null>(null);
    const { pending, status, error, fetchREQ } = useAppMutationRequest(
      async (_data: { username: string; password: string; phone: string }) => {
        data.value = await $api("/auth/register", {
          body: {
            username: _data.username,
            password: _data.password,
            phone: _data.phone,
            fcmToken: null,
          },
          method: "POST",
        });
      },
    );
    const run = safeMutate(fetchREQ);

    const registerFn = async (_data: {
      username: string;
      password: string;
      phone: string;
    }) => {
      await run(_data);
      if (status.value === "error") console.log(error.value);
    };

    return { data, pending, error, status, fetchREQ: registerFn };
  };

  return {
    login,
    logout,
    loginWithQydha,
    confirmLoginWithQydha,
    register,
    registerConfirm,
  };
};
