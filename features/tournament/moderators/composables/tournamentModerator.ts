import type {
  IModerator,
  IModeratorCreate,
  IModeratorUpdate,
} from "~/features/tournament/models/tournamentModeratorr";
import { useAppQuery } from "~/composables/query/useAppQuery";
import { invalidateAppQueries } from "~/composables/query/queryClient";
import { appKeys } from "~/composables/queryKeys";
import {
  awaitInitialQuery,
  useManualAppQuery,
} from "~/features/tournament/shared/composables/useManualAppQuery";
import { useTournamentMutation } from "~/features/tournament/shared/composables/useTournamentMutation";

const invalidateModerators = () =>
  invalidateAppQueries(appKeys.tournamentModerators);

export const useTournamentModerator = () => {
  const { $api } = useNuxtApp();

  const getAllmoderators = async () => {
    const tourId = ref();
    const { data, pending, error, refresh, status, execute } =
      useManualAppQuery<IModerator[]>({
        queryKey: () => appKeys.tournaments.moderators({ tourId: tourId.value }),
        queryFn: () => $api(`/tournaments/${tourId.value}/moderators`),
      });
    const fetchREQ = async (tour_id: string) => {
      tourId.value = tour_id;
      await execute();
    };
    return { data, pending, error, refresh, status, fetchREQ };
  };

  const addModerator = () =>
    useTournamentMutation(
      async (tour_id: string, new_body: IModeratorCreate) => {
        await $api(`/tournaments/${tour_id}/moderators`, {
          method: "post",
          body: new_body,
        });
      },
      { onSuccess: () => invalidateModerators() },
    );

  const deleteModerator = () =>
    useTournamentMutation(
      async (tour_id: string, moderator_id: string) => {
        await $api(`tournaments/${tour_id}/moderators/${moderator_id}`, {
          method: "delete",
        });
      },
      { onSuccess: () => invalidateModerators() },
    );

  const updateModerator = () =>
    useTournamentMutation(
      async (
        tour_id: string,
        moderator_id: string,
        new_moderator: IModeratorUpdate,
      ) => {
        await $api(`tournaments/${tour_id}/moderators/${moderator_id}`, {
          method: "put",
          body: new_moderator,
        });
      },
      { onSuccess: () => invalidateModerators() },
    );

  const getModeratorpermissions = async () => {
    const result = useAppQuery<{ permissions: string[] }>({
      queryKey: () => appKeys.match("getModeratorpermissions"),
      queryFn: () => $api("/tournaments/moderator-permissions"),
    });
    await awaitInitialQuery(result);
    const { data, pending, error, refresh } = result;
    return { data, pending, error, refresh };
  };

  return {
    addModerator,
    deleteModerator,
    updateModerator,
    getModeratorpermissions,
    getAllmoderators,
  };
};
