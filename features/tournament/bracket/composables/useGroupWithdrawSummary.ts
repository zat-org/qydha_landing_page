import { useTournamentBracketStore } from "~/features/tournament/bracket/stores";
import { countGroupWithdraws } from "~/features/tournament/match/utils/matchWithdraw.utils";

export function useGroupWithdrawSummary() {
  const { can } = usePermissions();
  const tourStore = useTournamentBracketStore();

  const canSeeWithdrawPanel = computed(() => can(PERMISSIONS.withdrawals.read));

  const counts = computed(() =>
    countGroupWithdraws(tourStore.selectedGroup?.matches),
  );

  return { canSeeWithdrawPanel, counts };
}
