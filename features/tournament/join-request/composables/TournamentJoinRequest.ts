import {
  type GetTournamentJoinRequestParams,
  type GetTournamentJoinRequestResponse,
  TournamentJoinRequestState,
  TournamentJoinRequestType,
  type GetTournamentAcceptedTeamsJoinRequestResponse,
  type GetTeamJoinRequestsParams,
  type GetTeamJoinRequestsResponse,
  type TeamJoinRequestPatchAction,
  type UpdateTournamentTeamJoinRequestsRequest,
} from "~/features/tournament/models/TournamentJoinRequest";
import {
  allApplicableBody,
  buildTeamJoinRequestsQuery,
  extractApiErrorMessage,
  randomRequestsBody,
  selectedIdsBody,
} from "~/features/tournament/join-request/composables/joinRequestQuery.utils";
import { useAppQuery } from "~/composables/query/useAppQuery";
import { invalidateAppQueries } from "~/composables/query/queryClient";
import { appKeys } from "~/composables/queryKeys";
import { awaitInitialQuery } from "~/features/tournament/shared/composables/useManualAppQuery";
import { useTournamentMutation } from "~/features/tournament/shared/composables/useTournamentMutation";
import { invalidateJoinRequestLists } from "~/features/tournament/shared/tournamentQueryInvalidation";

const TournamentJoinRequestTypeLabel: Record<
  TournamentJoinRequestType,
  string
> = {
  [TournamentJoinRequestType.Single]: "طلبات  فردية",
  [TournamentJoinRequestType.Team]: "طلبات الفرق ",
};
const TournamentJoinRequestTypeColors: Record<
  TournamentJoinRequestType,
  string
> = {
  [TournamentJoinRequestType.Single]: "success",
  [TournamentJoinRequestType.Team]: "info",
};
const TournamentJoinRequestStateLabel: Record<
  TournamentJoinRequestState,
  string
> = {
  [TournamentJoinRequestState.Approved]: "تم الموافقة",
  [TournamentJoinRequestState.Pending]: "يتم المراجعة",
  [TournamentJoinRequestState.Rejected]: "تم الرفض",
  [TournamentJoinRequestState.InConsideration]: "في انتظار ضمه لفريق",
  [TournamentJoinRequestState.WaitingApproval]: "في انتظار الموافقة",
  [TournamentJoinRequestState.Withdrawn]: "تم الانسحاب",
};

const TournamentJoinRequestStateColors: Record<
  TournamentJoinRequestState,
  string
> = {
  [TournamentJoinRequestState.Approved]: "success",
  [TournamentJoinRequestState.Pending]: "warning",
  [TournamentJoinRequestState.Rejected]: "error",
  [TournamentJoinRequestState.InConsideration]: "warning",
  [TournamentJoinRequestState.WaitingApproval]: "info",
  [TournamentJoinRequestState.Withdrawn]: "neutral",
};

const refreshJoinRequestLists = (tournamentId?: string) =>
  invalidateJoinRequestLists(tournamentId);

export const useTournamentJoinRequest = () => {
  const { $api } = useNuxtApp();
  const toast = useToast();

  const getTeamJoinRequests = (
    tournamentId: string,
    params: Ref<GetTeamJoinRequestsParams>,
    instanceKey: string,
  ) => {
    return useAppQuery<GetTeamJoinRequestsResponse>({
      queryKey: () =>
        appKeys.tournaments.joinRequests({
          kind: "teamRequests",
          instanceKey,
          tournamentId,
          params: { ...unref(params) },
        }),
      queryFn: () => {
        const p = unref(params);
        const query = buildTeamJoinRequestsQuery(p);
        return $api(
          `/tournaments/${tournamentId}/tournament-team-join-requests?${query}`,
        );
      },
    });
  };

  const patchJoinRequests = async (
    tournamentId: string,
    action: TeamJoinRequestPatchAction,
    body?: UpdateTournamentTeamJoinRequestsRequest,
  ): Promise<boolean> => {
    if (action === "approve") {
      try {
        await $api(
          `/tournaments/${tournamentId}/tournament-team-join-requests/approve`,
          { method: "patch" },
        );
        toast.add({ title: "تم اعتماد طلبات الانضمام", color: "success" });
        await refreshJoinRequestLists(tournamentId);
        return true;
      } catch (error) {
        toast.add({
          title: extractApiErrorMessage(error),
          color: "error",
        });
        return false;
      }
    }

    if (!body) {
      toast.add({ title: "بيانات الطلب غير صالحة", color: "warning" });
      return false;
    }

    try {
      await $api(
        `/tournaments/${tournamentId}/tournament-team-join-requests/${action}`,
        { method: "patch", body },
      );
      toast.add({ title: "تم تنفيذ الإجراء", color: "success" });
      await refreshJoinRequestLists(tournamentId);
      return true;
    } catch (error) {
      toast.add({
        title: extractApiErrorMessage(error),
        color: "error",
      });
      return false;
    }
  };

  /** @deprecated Use patchJoinRequests with selectedIdsBody / randomRequestsBody */
  const patchTeamJoinRequests = async (
    tournamentId: string,
    action: TeamJoinRequestPatchAction,
    joinRequestIds?: string[],
    targetedPlaceId: string | null = null,
  ) => {
    if (action === "approve") {
      return patchJoinRequests(tournamentId, "approve");
    }
    if (!joinRequestIds?.length) {
      toast.add({ title: "اختر طلباً واحداً على الأقل", color: "warning" });
      return false;
    }
    return patchJoinRequests(
      tournamentId,
      action,
      selectedIdsBody(joinRequestIds, action === "consider" ? targetedPlaceId : null),
    );
  };

  const considerAllApplicable = (tournamentId: string) =>
    patchJoinRequests(tournamentId, "consider", allApplicableBody());

  const considerRandom = (
    tournamentId: string,
    randomRequestsCount: number,
    targetedPlaceId: string,
  ) =>
    patchJoinRequests(
      tournamentId,
      "consider",
      randomRequestsBody(randomRequestsCount, targetedPlaceId),
    );

  const considerSelected = (
    tournamentId: string,
    joinRequestIds: string[],
    targetedPlaceId: string,
  ) =>
    patchJoinRequests(
      tournamentId,
      "consider",
      selectedIdsBody(joinRequestIds, targetedPlaceId),
    );

  const getTournamentJoinRequests = (
    tournamentId: string,
    params: Ref<GetTournamentJoinRequestParams>,
  ) => {
    const param = ref(params);
    return useAppQuery<GetTournamentJoinRequestResponse>({
      queryKey: () =>
        appKeys.tournaments.joinRequests({
          kind: "tournamentJoinRequests",
          tournamentId,
          params: { ...unref(param) },
        }),
      queryFn: () =>
        $api(`/tournaments/${tournamentId}/tournament-team-join-requests`, {
          params: unref(param),
        }),
    });
  };

  const getTouranmentnumberofUserWantstoIn = (tournamentId: string) => {
    return useAppQuery<number>({
      queryKey: () =>
        appKeys.tournaments.joinRequests({
          kind: "numberOfUserWantsToIn",
          tournamentId,
        }),
      unwrap: false,
      queryFn: async () => {
        const [teamsResponse, singlesResponse] = await Promise.all([
          $api<{ data: GetTournamentJoinRequestResponse; message: string }>(
            `/tournaments/${tournamentId}/join-requests/`,
            {
              params: {
                state: TournamentJoinRequestState.WaitingApproval,
                type: TournamentJoinRequestType.Team,
              },
              method: "get",
            },
          ),
          $api<{ data: GetTournamentJoinRequestResponse; message: string }>(
            `/tournaments/${tournamentId}/join-requests/`,
            {
              params: {
                state: TournamentJoinRequestState.WaitingApproval,
                type: TournamentJoinRequestType.Single,
              },
              method: "get",
            },
          ),
        ]);

        const teamsCount = teamsResponse.data?.totalCount ?? 0;
        const singlesCount = singlesResponse.data?.totalCount ?? 0;

        return teamsCount * 2 + singlesCount;
      },
    });
  };

  const getTournamnetAcceptedSingleJoinRequest = async (
    tournamentId: string,
    params: Ref<GetTournamentJoinRequestParams>,
  ) => {
    const param = params;

    watch(
      [() => param.value?.state, () => param.value?.type],
      () => {
        if (param.value) {
          param.value.pageNumber = 1;
        }
      },
    );
    const result = useAppQuery<GetTournamentJoinRequestResponse>({
      queryKey: () =>
        appKeys.tournaments.acceptedSingles({
          tournamentId,
          params: { ...param.value },
        }),
      queryFn: () =>
        $api(`/tournaments/${tournamentId}/join-requests`, {
          params: unref(param),
        }),
    });
    await awaitInitialQuery(result);
    return result;
  };

  const getTournamnetAcceptedTeamsJoinRequest = async (
    tournamentId: string,
    params: Ref<{ pageNumber: number; pageSize: number }>,
  ) => {
    const param = ref(params);
    const result = useAppQuery<GetTournamentAcceptedTeamsJoinRequestResponse>({
      queryKey: () =>
        appKeys.tournaments.acceptedTeams({
          tournamentId,
          params: { ...unref(param) },
        }),
      queryFn: () =>
        $api(`/tournaments/${tournamentId}/join-requests/staged-teams`, {
          params: unref(param),
        }),
    });
    await awaitInitialQuery(result);
    return result;
  };

  const AcceptJoinRequest = () =>
    useTournamentMutation(
      async (_joinRequestId: string, _tournamentId: string) => {
        await $api(
          `/tournaments/${_tournamentId}/join-request/${_joinRequestId}/accept`,
          { method: "patch" },
        );
      },
      {
        onSuccess: async (_data, [, _tournamentId]) => {
          await refreshJoinRequestLists(_tournamentId);
          toast.add({ title: "تم القبول بنجاح", color: "success" });
        },
      },
    );

  const RejectJoinRequest = () =>
    useTournamentMutation(
      async (_joinRequestId: string, _tournamentId: string) => {
        await $api(`/tournaments/join-request/${_joinRequestId}/reject`, {
          method: "patch",
        });
      },
      {
        onSuccess: async () => {
          await invalidateAppQueries(appKeys.tournamentJoinRequests);
          toast.add({ title: "تم الرفض بنجاح", color: "error" });
        },
      },
    );

  const RevertJoinRequest = () =>
    useTournamentMutation(
      async (_joinRequestId: string, _tournamentId: string) => {
        await $api(
          `/tournaments/${_tournamentId}/join-request/${_joinRequestId}/revert`,
          { method: "patch" },
        );
      },
      {
        onSuccess: async (_data, [, _tournamentId]) => {
          await refreshJoinRequestLists(_tournamentId);
          toast.add({ title: "تم التراجع بنجاح", color: "success" });
        },
      },
    );

  const MergeSingles = () => {
    const { pending, status, error, fetchREQ } = useTournamentMutation(
      async (_tournamentId: string) => {
        await $api(`/tournaments/${_tournamentId}/join-request/merge`, {
          method: "patch",
        });
      },
      {
        onSuccess: async () => {
          await Promise.all([
            invalidateAppQueries(appKeys.tournamentAcceptedTeams),
            invalidateAppQueries(appKeys.tournamentAcceptedSingles),
          ]);
          toast.add({ title: "تم الدمج بنجاح", color: "success" });
        },
      },
    );
    return { pending, status, error, fetchReq: fetchREQ };
  };

  const AutoCompleteJoinRequest = () => {
    const { pending, status, error, fetchREQ } = useTournamentMutation(
      async (_tournamentId: string) => {
        await $api(
          `/tournaments/${_tournamentId}/join-request/auto-complete`,
          { method: "patch" },
        );
      },
      {
        onSuccess: async (_data, [_tournamentId]) => {
          await refreshJoinRequestLists(_tournamentId);
          toast.add({ title: "تم الاكمال التلقائي بنجاح", color: "success" });
        },
      },
    );
    return { pending, status, error, fetchReq: fetchREQ };
  };

  const getTournamentJoinRequestStateOptions = () => {
    const options = [
      { label: "الكل", value: null, color: null },
      ...Object.values(TournamentJoinRequestState).map((value) => ({
        label: TournamentJoinRequestStateLabel[value],
        color: TournamentJoinRequestStateColors[value],
        value,
      })),
    ];
    return options;
  };
  const getState = (value: string): any => {
    return getTournamentJoinRequestStateOptions().find(
      (op) => op.value == value,
    );
  };
  const getTournamentJoinRequestTypeOptions = () => {
    const options = [
      { label: "الكل", value: null, color: null },
      ...Object.values(TournamentJoinRequestType).map((value) => ({
        label: TournamentJoinRequestTypeLabel[value],
        color: TournamentJoinRequestTypeColors[value],
        value,
      })),
    ];
    return options;
  };

  const getType = (value: string): any => {
    return getTournamentJoinRequestTypeOptions().find(
      (op) => op.value == value,
    );
  };

  const submitAcceptedTeams = () =>
    useTournamentMutation(
      async (_tournamentId: string) => {
        await $api(`/tournaments/${_tournamentId}/join-request/submit`, {
          method: "post",
        });
      },
      {
        onSuccess: async () => {
          await invalidateAppQueries(appKeys.tournamentAcceptedTeams);
          toast.add({ title: "تم التسليم بنجاح", color: "success" });
        },
      },
    );

  return {
    getTournamentJoinRequests,
    getTeamJoinRequests,
    patchJoinRequests,
    patchTeamJoinRequests,
    considerAllApplicable,
    considerRandom,
    considerSelected,
    getTouranmentnumberofUserWantstoIn,
    getTournamnetAcceptedSingleJoinRequest,
    getTournamnetAcceptedTeamsJoinRequest,
    AcceptJoinRequest,
    RejectJoinRequest,
    RevertJoinRequest,
    AutoCompleteJoinRequest,
    getTournamentJoinRequestStateOptions,
    getTournamentJoinRequestTypeOptions,
    submitAcceptedTeams,
    MergeSingles,
    getState,
    getType,
  };
};
