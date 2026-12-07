import type { GenerateQualificationBracketsPayload } from "~/features/tournament/models/group";
import { invalidateAppQueries } from "~/composables/query/queryClient";
import { useTournamentMutation } from "~/features/tournament/shared/composables/useTournamentMutation";
import {
  invalidateTournamentOverview,
  invalidateTournamentTeams,
  roundsGroupDetailsKey,
} from "~/features/tournament/shared/tournamentQueryInvalidation";

export function useQualificationStage() {
  const { $api } = useNuxtApp();

  const generateBrackets = () =>
    useTournamentMutation(
      async (tourId: string, body: GenerateQualificationBracketsPayload) => {
        await $api(
          `/tournaments/${tourId}/qualification-stage/generate-brackets`,
          {
            method: "POST",
            body,
          },
        );
      },
      { onSuccess: (_data, [tourId]) => invalidateTournamentOverview(tourId) },
    );

  const revertGeneratedBrackets = () =>
    useTournamentMutation(
      async (tourId: string) => {
        await $api(
          `/tournaments/${tourId}/qualification-stage/revert-generated-brackets`,
          { method: "POST" },
        );
      },
      { onSuccess: (_data, [tourId]) => invalidateTournamentOverview(tourId) },
    );

  const confirmBrackets = () =>
    useTournamentMutation(
      async (tourId: string) => {
        await $api(
          `/tournaments/${tourId}/qualification-stage/confirm-brackets`,
          { method: "POST" },
        );
      },
      { onSuccess: (_data, [tourId]) => invalidateTournamentOverview(tourId) },
    );

  const revertTeamLinking = () =>
    useTournamentMutation(
      async (tourId: string) => {
        await $api(
          `/tournaments/${tourId}/qualification-stage/revert-team-linking`,
          { method: "POST" },
        );
      },
      {
        onSuccess: async (_data, [tourId]) => {
          await Promise.all([
            invalidateTournamentOverview(tourId),
            invalidateTournamentTeams(),
          ]);
        },
      },
    );

  const confirmResults = () =>
    useTournamentMutation(
      async (tourId: string) => {
        await $api(
          `/tournaments/${tourId}/qualification-stage/confirm-results`,
          { method: "PATCH" },
        );
      },
      {
        onSuccess: async (_data, [tourId]) => {
          await Promise.all([
            invalidateTournamentOverview(tourId),
            invalidateTournamentTeams(),
          ]);
        },
      },
    );

  /** Tournament + groups (incl. group details) + rounds of one group. */
  const invalidateGroupAction = async (tourId: string, groupId: string) => {
    await Promise.all([
      invalidateTournamentOverview(tourId),
      invalidateAppQueries(roundsGroupDetailsKey(tourId, groupId)),
    ]);
  };

  const startGroup = () =>
    useTournamentMutation(
      async (tourId: string, groupId: string) => {
        await $api(
          `/tournaments/${tourId}/qualification-stage/groups/${groupId}/start`,
          { method: "PATCH" },
        );
      },
      {
        onSuccess: (_data, [tourId, groupId]) =>
          invalidateGroupAction(tourId, groupId),
      },
    );

  const resetGroup = () =>
    useTournamentMutation(
      async (tourId: string, groupId: string) => {
        await $api(
          `/tournaments/${tourId}/qualification-stage/groups/${groupId}/reset`,
          { method: "PATCH" },
        );
      },
      {
        onSuccess: (_data, [tourId, groupId]) =>
          invalidateGroupAction(tourId, groupId),
      },
    );

  const finishGroup = () =>
    useTournamentMutation(
      async (tourId: string, groupId: string) => {
        await $api(
          `/tournaments/${tourId}/qualification-stage/groups/${groupId}/finish`,
          { method: "PATCH" },
        );
      },
      {
        onSuccess: (_data, [tourId, groupId]) =>
          invalidateGroupAction(tourId, groupId),
      },
    );

  const resumeGroup = () =>
    useTournamentMutation(
      async (tourId: string, groupId: string) => {
        await $api(
          `/tournaments/${tourId}/qualification-stage/groups/${groupId}/resume`,
          { method: "PATCH" },
        );
      },
      {
        onSuccess: (_data, [tourId, groupId]) =>
          invalidateGroupAction(tourId, groupId),
      },
    );

  return {
    generateBrackets,
    revertGeneratedBrackets,
    confirmBrackets,
    revertTeamLinking,
    confirmResults,
    startGroup,
    resetGroup,
    finishGroup,
    resumeGroup,
  };
}
