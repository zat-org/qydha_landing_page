import { defineStore } from "pinia";
import { GroupType } from "~/features/tournament/models/group";
import type { DetailTournament } from "~/features/tournament/models/tournament";
import type {
  PhaseAction,
  PhaseStateConfig,
  TournamentPhaseContext,
} from "~/features/tournament/detail/types/phase.types";
import { getPhaseConfig } from "../tournamentPhase.config";

export function buildPhaseContextFromTour(
  tour: DetailTournament,
  globalPermissions: PermissionSet,
): TournamentPhaseContext {
  const finalGroup = tour.tournament.groups?.find(
    (g) => g.type === GroupType.Final || g.stageType === "Final",
  );
  const tournamentPermissions = resolveTournamentPermissions(
    tour.requesterPrivilege?.privilege,
    tour.requesterPrivilege?.permissions,
  );

  return {
    tournamentId: tour.tournament.id,
    canModify: hasPermission(
      [globalPermissions, tournamentPermissions],
      PERMISSIONS.tournaments.update,
    ),
    detailedState: tour.tournament.detailedState,
    tournamentState: tour.tournament.state,
    finalGroupState: finalGroup?.state,
    hasQualificationStage:
      (tour.tournament.qualificationStagePlaces ?? []).length > 0,
  };
}

const emptyContext: TournamentPhaseContext = {
  tournamentId: "",
  canModify: false,
};

export const useTournamentPhaseStore = defineStore("tournamentPhase", () => {
  const context = ref<TournamentPhaseContext>({ ...emptyContext });

  const phaseConfig = computed<PhaseStateConfig>(() =>
    getPhaseConfig(context.value.detailedState),
  );

  const visibleActions = computed<PhaseAction[]>(() =>
    phaseConfig.value.actions.filter((action) =>
      action.canExecute(context.value),
    ),
  );

  const phaseLabel = computed(() => phaseConfig.value.label);

  function syncFromTour(tour: DetailTournament, globalPermissions: PermissionSet) {
    context.value = buildPhaseContextFromTour(tour, globalPermissions);
  }

  function syncContext(next: TournamentPhaseContext) {
    context.value = next;
  }

  function reset() {
    context.value = { ...emptyContext };
  }

  return {
    context,
    phaseConfig,
    visibleActions,
    phaseLabel,
    syncContext,
    syncFromTour,
    reset,
  };
});
