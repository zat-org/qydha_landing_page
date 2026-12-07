import type {
  GetTournamentUserQuestionsParams,
  PagedList,
  TournamentUserQuestion,
} from "~/features/tournament/models/userQuestion";
import { useAppQuery } from "~/composables/query/useAppQuery";
import { invalidateAppQueries } from "~/composables/query/queryClient";
import { appKeys } from "~/composables/queryKeys";
import { useTournamentMutation } from "~/features/tournament/shared/composables/useTournamentMutation";
import { tournamentUserQuestionsRoot } from "~/features/tournament/shared/tournamentQueryInvalidation";

function buildQuestionsQuery(p: GetTournamentUserQuestionsParams): Record<string, string> {
  const query: Record<string, string> = {
    pageNumber: String(p.pageNumber),
    pageSize: String(p.pageSize),
  };
  if (p.searchToken) {
    query.searchToken = p.searchToken;
  }
  return query;
}

export const useTournamentUserQuestionsApi = () => {
  const { $api } = useNuxtApp();

  const getQuestions = (
    tour_id: string,
    params: Ref<GetTournamentUserQuestionsParams>,
  ) => {
    return useAppQuery<PagedList<TournamentUserQuestion>>({
      queryKey: () =>
        appKeys.tournaments.userQuestions(tour_id, { ...unref(params) }),
      queryFn: () =>
        $api(`/tournaments/${tour_id}/questions`, {
          query: buildQuestionsQuery(unref(params)),
        }),
    });
  };

  const answerQuestion = () =>
    useTournamentMutation(
      async (
        tour_id: string,
        question_id: string,
        _params: GetTournamentUserQuestionsParams,
      ) => {
        await $api(
          `/tournaments/${tour_id}/questions/${question_id}/answer`,
          { method: "patch" },
        );
      },
      {
        onSuccess: (_data, [tour_id]) =>
          invalidateAppQueries(tournamentUserQuestionsRoot(tour_id)),
      },
    );

  const deleteQuestion = () =>
    useTournamentMutation(
      async (
        tour_id: string,
        question_id: string,
        _params: GetTournamentUserQuestionsParams,
      ) => {
        await $api(`/tournaments/${tour_id}/questions/${question_id}`, {
          method: "delete",
        });
      },
      {
        onSuccess: (_data, [tour_id]) =>
          invalidateAppQueries(tournamentUserQuestionsRoot(tour_id)),
      },
    );

  return { getQuestions, answerQuestion, deleteQuestion };
};
