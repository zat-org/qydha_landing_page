import { invalidateAppQueries } from "~/composables/query/queryClient";
import { appKeys } from "~/composables/queryKeys";

/** Prefix for every groups query of a tournament (all stage/place filters + group details). */
export const tournamentGroupsRoot = (tournamentId: string) =>
  ["tournaments", tournamentId, "groups"] as const;

/** Prefix for every user-questions query of a tournament (all pages/filters). */
export const tournamentUserQuestionsRoot = (tournamentId: string) =>
  ["tournaments", tournamentId, "userQuestions"] as const;

/** Prefix for every round-details query of a group (`appKeys.match("getRoundsGroupDetails", ...)`). */
export const roundsGroupDetailsKey = (
  tournamentId: string,
  groupId: string,
) => appKeys.match("getRoundsGroupDetails", tournamentId, groupId);

export const invalidateTournamentDetail = (tournamentId: string) =>
  invalidateAppQueries(appKeys.tournaments.detail(tournamentId));

export const invalidateTournamentGroups = (tournamentId: string) =>
  invalidateAppQueries(tournamentGroupsRoot(tournamentId));

/** Tournament detail + all of its group queries. */
export const invalidateTournamentOverview = async (tournamentId: string) => {
  await Promise.all([
    invalidateTournamentDetail(tournamentId),
    invalidateTournamentGroups(tournamentId),
  ]);
};

/** All teams lists (`/teams`, not-in-group teams) + lifecycle teamsCount. */
export const invalidateTournamentTeams = () =>
  invalidateAppQueries(appKeys.tournamentTeams);

/** Join-request lists (team requests, accepted teams/singles, counters) + optional tournament detail/places. */
export const invalidateJoinRequestLists = async (tournamentId?: string) => {
  await Promise.all([
    invalidateAppQueries(appKeys.tournamentJoinRequests),
    ...(tournamentId
      ? [
          invalidateAppQueries(appKeys.tournaments.detail(tournamentId)),
          invalidateAppQueries(appKeys.tournaments.places(tournamentId)),
        ]
      : []),
  ]);
};
