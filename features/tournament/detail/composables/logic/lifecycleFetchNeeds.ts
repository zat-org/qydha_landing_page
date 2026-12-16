import { TournamentDetailedState } from "~/features/tournament/models/tournament";
import type { PhaseLifecycleFetchNeeds } from "~/features/tournament/detail/types/phase.types";

export const LIFECYCLE_FETCH_NONE: PhaseLifecycleFetchNeeds = {
  places: false,
  teamsCount: false,
  joinSummary: false,
  groupMatches: false,
  finalGroup: false,
};

export const LIFECYCLE_FETCH = {
  teams: {
    places: true,
    teamsCount: true,
    joinSummary: false,
    groupMatches: false,
    finalGroup: false,
  },
  joinRequests: {
    places: true,
    teamsCount: false,
    joinSummary: true,
    groupMatches: false,
    finalGroup: false,
  },
  groupsHierarchy: {
    places: true,
    teamsCount: false,
    joinSummary: false,
    groupMatches: true,
    finalGroup: false,
  },
  finalGroup: {
    places: false,
    teamsCount: false,
    joinSummary: false,
    groupMatches: false,
    finalGroup: true,
  },
  bracket: LIFECYCLE_FETCH_NONE,
  none: LIFECYCLE_FETCH_NONE,
} as const satisfies Record<string, PhaseLifecycleFetchNeeds>;

/** Mirrors `TOURNAMENT_PHASE_CONFIG[].lifecycle` kind → fetch flags. */
export function lifecycleFetchNeedsForState(
  state: TournamentDetailedState | undefined,
): PhaseLifecycleFetchNeeds {
  if (!state) return LIFECYCLE_FETCH_NONE;

  switch (state) {
    case TournamentDetailedState.Created:
    case TournamentDetailedState.ManagingTeams:
    case TournamentDetailedState.ManagingFinalStageQualifiedTeams:
      return LIFECYCLE_FETCH.teams;

    case TournamentDetailedState.ReceivingJoinRequests:
    case TournamentDetailedState.ManagingJoinRequests:
      return LIFECYCLE_FETCH.joinRequests;

    case TournamentDetailedState.LinkingQualificationStageTeams:
    case TournamentDetailedState.ManagingQualificationStageBrackets:
    case TournamentDetailedState.WaitingQualificationStageStarting:
    case TournamentDetailedState.QualificationStageRunning:
    case TournamentDetailedState.QualificationStageFinished:
      return LIFECYCLE_FETCH.groupsHierarchy;

    case TournamentDetailedState.LinkingFinalGroupTeams:
    case TournamentDetailedState.ManagingFinalGroupBracket:
      return LIFECYCLE_FETCH.finalGroup;

    case TournamentDetailedState.WaitingFinalGroupStarting:
    case TournamentDetailedState.FinalGroupRunning:
    case TournamentDetailedState.Finished:
      return LIFECYCLE_FETCH.bracket;

    default:
      return LIFECYCLE_FETCH_NONE;
  }
}
