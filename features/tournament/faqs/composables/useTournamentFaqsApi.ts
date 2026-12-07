import type {
  TournamentFaq,
  TournamentFaqInput,
} from "~/features/tournament/models/faq";
import { useAppQuery } from "~/composables/query/useAppQuery";
import { invalidateAppQueries } from "~/composables/query/queryClient";
import { appKeys } from "~/composables/queryKeys";
import { useTournamentMutation } from "~/features/tournament/shared/composables/useTournamentMutation";

const refreshFaqs = (tour_id: string) =>
  invalidateAppQueries(appKeys.tournaments.faqs(tour_id));

export const useTournamentFaqsApi = () => {
  const { $api } = useNuxtApp();

  const getFaqs = (tour_id: string) => {
    return useAppQuery<TournamentFaq[]>({
      queryKey: () => appKeys.tournaments.faqs(tour_id),
      queryFn: () => $api(`/tournaments/${tour_id}/faqs`),
    });
  };

  const createFaq = () =>
    useTournamentMutation(
      async (tour_id: string, body: TournamentFaqInput) => {
        await $api(`/tournaments/${tour_id}/faqs`, {
          method: "post",
          body,
        });
      },
      { onSuccess: (_data, [tour_id]) => refreshFaqs(tour_id) },
    );

  const updateFaq = () =>
    useTournamentMutation(
      async (tour_id: string, faq_id: string, body: TournamentFaqInput) => {
        await $api(`/tournaments/${tour_id}/faqs/${faq_id}`, {
          method: "put",
          body,
        });
      },
      { onSuccess: (_data, [tour_id]) => refreshFaqs(tour_id) },
    );

  const deleteFaq = () =>
    useTournamentMutation(
      async (tour_id: string, faq_id: string) => {
        await $api(`/tournaments/${tour_id}/faqs/${faq_id}`, {
          method: "delete",
        });
      },
      { onSuccess: (_data, [tour_id]) => refreshFaqs(tour_id) },
    );

  return { getFaqs, createFaq, updateFaq, deleteFaq };
};
