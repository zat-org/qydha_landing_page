import type { TournamentDetailedState } from "~/features/tournament/models/tournament";

export function useTournamentEditLogic() {
  const { can } = usePermissions();

  const canUpdateTournament = (_detailedState: TournamentDetailedState) =>
    can(PERMISSIONS.tournaments.update);

  return {
    canUpdateTournament,
  };
}
