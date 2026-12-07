import {
  type DetailTournamentRequest,
  type GetTournamentRequestParams,
  type getTournamentRequestResponse,
  type TournamentCreationRequest,
  type UpdateTournamentCreationRequest,
  TournamentRequestState,
} from "~/features/tournament/models/tournamentRequest";
import { TournamentPrizeCurrency } from "~/features/tournament/models/tournamentPrize";
import { TournamentType } from "~/features/tournament/models/tournamenetType";
import { useAppQuery } from "~/composables/query/useAppQuery";
import { invalidateAppQueries } from "~/composables/query/queryClient";
import { appKeys } from "~/composables/queryKeys";
import { useTournamentMutation } from "~/features/tournament/shared/composables/useTournamentMutation";

type TournamentRequestsPage = getTournamentRequestResponse["data"];

const toCreationRequestListQuery = (params: GetTournamentRequestParams) => {
  const query: Record<string, string | number> = {
    PageNumber: params.pageNumber,
    PageSize: params.pageSize,
  };
  const search = params.searchToken?.trim();
  if (search) query.SearchToken = search;
  if (params.type) query.Type = params.type;
  if (params.state) query.State = params.state;
  return query;
};

const tournamentStateLabels: Record<TournamentRequestState, string> = {
  [TournamentRequestState.Pending]: "جاري المراجعة",
  [TournamentRequestState.Approved]: "تم الموافقة ",
  [TournamentRequestState.Rejected]: "تم الرفض",
  [TournamentRequestState.Canceled]: "تم الالغاء",
};
const tournamentStateColors: Record<
  TournamentRequestState,
  "warning" | "success" | "error" | "neutral"
> = {
  [TournamentRequestState.Pending]: "warning",
  [TournamentRequestState.Approved]: "success",
  [TournamentRequestState.Rejected]: "error",
  [TournamentRequestState.Canceled]: "neutral",
};

const getStateColor = (state: TournamentRequestState) => {
  return tournamentStateColors[state];
};
const tournamentTypeLabels: Record<TournamentType, string> = {
  [TournamentType.public]: "عامة",
  [TournamentType.private]: "خاصة ",
};

const tournamentTypeColors: Record<TournamentType, "info" | "neutral"> = {
  [TournamentType.public]: "info",
  [TournamentType.private]: "neutral",
};
const tournamentprizeCurrencyLable: Record<TournamentPrizeCurrency, string> = {
  [TournamentPrizeCurrency.USD]: "دولار أمريكي ",
  [TournamentPrizeCurrency.EGP]: "جنيه مصري ",
  [TournamentPrizeCurrency.SAR]: "ريال سعودي ",
  [TournamentPrizeCurrency.AED]: "درهم إماراتي ",
  [TournamentPrizeCurrency.EUR]: "يورو ",
  [TournamentPrizeCurrency.JOD]: "دينار أردني ",
  [TournamentPrizeCurrency.KWD]: "دينار كويتي ",
  [TournamentPrizeCurrency.TRY]: "ليرة تركية ",
  [TournamentPrizeCurrency.GBP]: "جنيه إسترليني ",
};

export const useTournamentRequest = () => {
  const { $api } = useNuxtApp();

  const invalidateTournamentRequestList = async () => {
    await Promise.all([
      invalidateAppQueries(appKeys.adminTourRequests.root),
      invalidateAppQueries(appKeys.organizerTourRequests.root),
    ]);
  };

  const AddTournamentRequest = () =>
    useTournamentMutation(
      async (_body: TournamentCreationRequest) => {
        const body = new FormData();
        body.append("title", _body.title);
        body.append("description", _body.description);
        body.append("contactPhone", _body.contactPhone);
        body.append("startAt", _body.startAt);
        body.append("endAt", _body.endAt);
        body.append("type", _body.type);
        body.append("locationDescription", _body.locationDescription);
        body.append("isContactPhoneCall", String(_body.isContactPhoneCall));
        body.append(
          "isContactPhoneWhatsapp",
          String(_body.isContactPhoneWhatsapp),
        );
        body.append("AddPlayersByQydha", String(_body.addPlayersByQydha));
        body.append("teamsCount", String(_body.teamsCount));
        body.append("tablesCount", String(_body.tablesCount));
        if (_body.addPlayersByQydha) {
          if (_body.joinRequestStartAt) {
            body.append("joinRequestStartAt", _body.joinRequestStartAt);
          }
          if (_body.joinRequestEndAt) {
            body.append("joinRequestEndAt", _body.joinRequestEndAt);
          }
          if (_body.joinRequestMaxCount) {
            body.append(
              "joinRequestMaxCount",
              String(_body.joinRequestMaxCount),
            );
          }
          if (_body.allowedJoinRequestType) {
            body.append(
              "allowedJoinRequestType",
              _body.allowedJoinRequestType,
            );
          }
          body.append(
            "minimumSubscriptionDays",
            String(_body.minimumSubscriptionDays),
          );
        }
        if (_body.tournamentPrivatePassword) {
          body.append(
            "tournamentPrivatePassword",
            _body.tournamentPrivatePassword,
          );
        }

        body.append("location", JSON.stringify(_body.location));
        if (_body.logo) body.append("logo", _body.logo);
        _body.sponsors.forEach((sponsor, index) => {
          body.append(`sponsors[${index}]`, sponsor);
        });
        body.append("prizes", JSON.stringify(_body.prizes));
        if (_body.rules.length > 0) {
          body.append(`rules`, JSON.stringify(_body.rules));
        } else {
          body.append("rules", "[]");
        }
        if (_body.qualificationsStageInfo) {
          body.append(
            "qualificationsStageInfo",
            JSON.stringify(_body.qualificationsStageInfo),
          );
        }

        await $api("/tournaments/creation-requests", {
          method: "post",
          body,
        });
      },
      { onSuccess: () => invalidateTournamentRequestList() },
    );

  const OrganizerCancelRequest = () =>
    useTournamentMutation(
      async (_id: string) => {
        await $api(`/tournaments/creation-requests/${_id}/cancel`, {
          method: "post",
        });
      },
      {
        onSuccess: async (_data, [id]) => {
          await Promise.all([
            invalidateTournamentRequestList(),
            invalidateAppQueries(appKeys.adminTourRequests.detail(id)),
          ]);
        },
      },
    );

  const AdminGetTournamentRequests = (
    params: Ref<GetTournamentRequestParams>,
  ) => {
    watch(
      [
        () => params.value.searchToken,
        () => params.value.state,
        () => params.value.type,
      ],
      () => {
        params.value.pageNumber = 1;
      },
    );

    const { data, status, pending } = useAppQuery<TournamentRequestsPage>({
      queryKey: () =>
        appKeys.adminTourRequests.list(
          toCreationRequestListQuery(params.value),
        ),
      queryFn: () =>
        $api("tournaments/creation-requests", {
          query: toCreationRequestListQuery(params.value),
        }),
    });
    return { data, status, pending };
  };

  const AdminApproveRequest = () =>
    useTournamentMutation(
      async (_id: string) => {
        await $api(`/tournaments/creation-requests/${_id}/approve`, {
          method: "post",
        });
      },
      {
        onSuccess: async (_data, [id]) => {
          await Promise.all([
            invalidateTournamentRequestList(),
            invalidateAppQueries(appKeys.adminTourRequests.detail(id)),
            invalidateAppQueries(appKeys.allTournaments),
          ]);
        },
      },
    );

  const AdminRejectRequest = () =>
    useTournamentMutation(
      async (_id: string) => {
        await $api(`/tournaments/creation-requests/${_id}/reject`, {
          method: "post",
        });
      },
      {
        onSuccess: async (_data, [id]) => {
          await Promise.all([
            invalidateTournamentRequestList(),
            invalidateAppQueries(appKeys.adminTourRequests.detail(id)),
          ]);
        },
      },
    );

  const AdminGetSingleTournamentRequest = (id: string) => {
    return useAppQuery<DetailTournamentRequest>({
      queryKey: () => appKeys.adminTourRequests.detail(unref(id)),
      queryFn: () => $api(`/tournaments/creation-requests/${unref(id)}`),
    });
  };

  const updateTournamentRequest = (id: string) => {
    const mutation = useTournamentMutation(
      async (_body: UpdateTournamentCreationRequest) => {
        const body = new FormData();
        body.append("title", _body.title);
        body.append("description", _body.description);
        body.append("contactPhone", _body.contactPhone);
        body.append("startAt", _body.startAt);
        body.append("endAt", _body.endAt);
        body.append("type", _body.type);
        body.append("locationDescription", _body.locationDescription);
        body.append("isContactPhoneCall", String(_body.isContactPhoneCall));
        body.append(
          "isContactPhoneWhatsapp",
          String(_body.isContactPhoneWhatsapp),
        );
        body.append(
          "AddPlayersByQydha",
          String(_body.addPlayersByQydha),
        );
        body.append("teamsCount", String(_body.teamsCount));
        body.append("tablesCount", String(_body.tablesCount));
        if (_body.addPlayersByQydha) {
          if (_body.joinRequestStartAt) {
            body.append("joinRequestStartAt", _body.joinRequestStartAt);
          }
          if (_body.joinRequestEndAt) {
            body.append("joinRequestEndAt", _body.joinRequestEndAt);
          }
          if (_body.joinRequestMaxCount) {
            body.append(
              "joinRequestMaxCount",
              String(_body.joinRequestMaxCount),
            );
          }
          if (_body.allowedJoinRequestType) {
            body.append(
              "allowedJoinRequestType",
              _body.allowedJoinRequestType,
            );
          }
          body.append(
            "minimumSubscriptionDays",
            String(_body.minimumSubscriptionDays ?? 0),
          );
        }
        if (_body.tournamentPrivatePassword) {
          body.append(
            "tournamentPrivatePassword",
            _body.tournamentPrivatePassword,
          );
        }

        body.append("location", JSON.stringify(_body.location));
        if (_body.logo) body.append("logo", _body.logo);

        body.append(
          "remainingSponsorsUrls",
          JSON.stringify(_body.remainingSponsorsUrls),
        );
        _body.sponsors.forEach((sponsor, index) => {
          body.append(`sponsors[${index}]`, sponsor);
        });
        body.append("prizes", JSON.stringify(_body.prizes));
        if (_body.rules.length > 0) {
          body.append(`rules`, JSON.stringify(_body.rules));
        } else {
          body.append("rules", "[]");
        }
        if (_body.qualificationsStageInfo) {
          body.append(
            "qualificationsStageInfo",
            JSON.stringify(_body.qualificationsStageInfo),
          );
        }

        await $api(`/tournaments/creation-requests/${unref(id)}`, {
          method: "put",
          body,
        });
      },
      // admin root already covers the single-request detail key
      { onSuccess: () => invalidateTournamentRequestList() },
    );
    const { pending, status, error, fetchREQ: fetchReq } = mutation;
    return { pending, status, error, fetchReq };
  };

  const getTournamnetStateOptions = () => {
    const options = [
      { label: "الكل", value: null, color: null },
      ...Object.values(TournamentRequestState).map((value) => ({
        label: tournamentStateLabels[value],
        color: tournamentStateColors[value],
        value,
      })),
    ];
    return options;
  };
  const getTournamentTypeOptions = () => {
    const options = [
      { label: "الكل", value: null, color: null },
      ...Object.values(TournamentType).map((value) => ({
        label: tournamentTypeLabels[value],
        color: tournamentTypeColors[value],
        value,
      })),
    ];
    return options;
  };
  const getTournamentPrizeCurrency = () => {
    const options = [
      ...Object.values(TournamentPrizeCurrency).map((value) => ({
        label: tournamentprizeCurrencyLable[value],
        value,
      })),
    ];
    return options;
  };

  return {
    AddTournamentRequest,
    OrganizerCancelRequest,
    AdminGetTournamentRequests,
    AdminApproveRequest,
    AdminRejectRequest,
    AdminGetSingleTournamentRequest,
    updateTournamentRequest,

    getTournamnetStateOptions,
    getTournamentTypeOptions,
    getTournamentPrizeCurrency,
    getStateColor,
  };
};
