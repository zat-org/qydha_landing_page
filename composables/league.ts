import type { State, TeamData } from "~/features/tournament/models/Player";
import { useAppMutationRequest } from "~/composables/query/useAppMutation";
import { useAppOnDemandQuery } from "~/composables/query/useAppOnDemandQuery";
import { safeMutate } from "~/composables/query/safeMutate";

export const useLeague = () => {
  const { $api } = useNuxtApp();

  const checkExistByPhone = async () => {
    const phoneNumber = ref<string>();
    const { data, pending, error, refresh, load, status } =
      useAppOnDemandQuery<State>({
        queryKey: computed(() => [
          "players",
          "checkExist",
          "phone",
          phoneNumber.value ?? "",
        ]),
        queryFn: () => $api(`/players/phone/${phoneNumber.value}`),
      });

    const fetchREQ = async (_phone_numebr: string) => {
      phoneNumber.value = _phone_numebr;
      await load();
    };

    return { data, pending, error, refresh, fetchREQ, status };
  };

  const checkExistByEmail = async () => {
    const email = ref<string>();
    const { data, pending, error, refresh, load, status } =
      useAppOnDemandQuery<State>({
        queryKey: computed(() => [
          "players",
          "checkExist",
          "email",
          email.value ?? "",
        ]),
        queryFn: () => $api(`/players/email/${email.value}`),
      });

    const fetchREQ = async (_email: string) => {
      email.value = _email;
      await load();
    };

    return { data, pending, error, refresh, fetchREQ, status };
  };

  const checkExistByID = async () => {
    const id = ref<string>();
    const { data, pending, error, refresh, load, status } =
      useAppOnDemandQuery<State>({
        queryKey: computed(() => [
          "players",
          "checkExist",
          "id",
          id.value ?? "",
        ]),
        queryFn: () => $api(`/players/${id.value}`),
      });

    const fetchREQ = async (_id: string) => {
      id.value = _id;
      await load();
    };

    return { data, pending, error, refresh, fetchREQ, status };
  };

  const sendOtp = () => {
    const data = ref<{ requestId: string } | null>(null);
    const { pending, status, error, fetchREQ } = useAppMutationRequest(
      async (vars: { firstPlayerId: string; secondPlayerId: string }) => {
        const res = await $api<{ data: { requestId: string }; message: string }>(
          "/send-team-confirmation-otp",
          {
            method: "post",
            body: {
              firstPlayerId: vars.firstPlayerId,
              secondPlayerId: vars.secondPlayerId,
            },
          },
        );
        data.value = res.data;
      },
    );
    const run = safeMutate(fetchREQ);

    return {
      data,
      pending,
      status,
      error,
      fetchREQ: (_firstPlayerid: string, _secoundPlayerid: string) => {
        data.value = null;
        return run({
          firstPlayerId: _firstPlayerid,
          secondPlayerId: _secoundPlayerid,
        });
      },
    };
  };

  const confirmOtp = () => {
    const data = ref<TeamData | null>(null);
    const { pending, status, error, fetchREQ } = useAppMutationRequest(
      async (vars: { firstotp: string; secoundotp: string; reqID: string }) => {
        const res = await $api<{ data: TeamData; message: string }>(
          "/confirm-team-otp",
          {
            method: "post",
            body: {
              firstPlayerOtp: vars.firstotp,
              SecondPlayerOtp: vars.secoundotp,
              requestId: vars.reqID,
            },
          },
        );
        data.value = res.data;
      },
    );
    const run = safeMutate(fetchREQ);

    return {
      data,
      pending,
      status,
      error,
      fetchREQ: (firstotp: string, secoundotp: string, reqID: string) => {
        data.value = null;
        return run({ firstotp, secoundotp, reqID });
      },
    };
  };

  return {
    checkExistByPhone,
    checkExistByEmail,
    checkExistByID,
    sendOtp,
    confirmOtp,
  };
};
