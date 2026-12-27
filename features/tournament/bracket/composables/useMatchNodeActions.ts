import type { Ref } from "vue";
import type { Match } from "~/features/tournament/models/group";
import { useMyAuthStore } from "@/store/Auth";
import StatusModal from "~/features/tournament/bracket/components/StatusModal.vue";
import EditModal from "~/features/tournament/bracket/components/EditModal.vue";
import MatchTeamPlayersModal from "~/features/tournament/bracket/components/MatchTeamPlayersModal.vue";
import type { MatchActionType } from "~/features/tournament/match/types/matchAction.types";
import type { MatchViewModel } from "~/features/tournament/match/types/matchViewModel.types";
import { useMatch } from "~/features/tournament/shared/composables/match";
import { matchManagementErrorDescription } from "~/features/tournament/match/utils/matchManagementError";

const refereeWarning = {
  warningIcon: "i-mdi-account-off-outline",
  warningTitle: "تأكد من خروج الحكم من التطبيق",
  warningDescription:
    "يجب أن يكون الحكم قد خرج من شاشة المباراة في تطبيق قيدها قبل تنفيذ هذا الإجراء، وإلا قد تحدث مشاكل في حالة اللعبة.",
};

export function useMatchNodeActions(
  match: Ref<Match>,
  vm: Ref<MatchViewModel>,
  hasStaffOrAdminPrivileges: Ref<boolean>,
) {
  const userStore = useMyAuthStore();
  const overlay = useOverlay();
  const toast = useToast();
  const route = useRoute();
  const config = useRuntimeConfig();
  const tournamentId = route.params.id?.toString() ?? "";

  const canUseAdminActions = computed(
    () => !!userStore.user && hasStaffOrAdminPrivileges.value,
  );
  const showRefereeIcon = computed(
    () => hasStaffOrAdminPrivileges.value && match.value.referee,
  );
  const canOpenUsTeamPlayers = computed(
    () => canUseAdminActions.value && !!match.value.usTeamId,
  );
  const canOpenThemTeamPlayers = computed(
    () => canUseAdminActions.value && !!match.value.themTeamId,
  );

  const openTeamPlayers = (side: "us" | "them") => {
    const teamId = side === "us" ? match.value.usTeamId : match.value.themTeamId;
    const teamName =
      side === "us" ? match.value.usTeamName : match.value.themTeamName;
    const canOpen =
      side === "us" ? canOpenUsTeamPlayers.value : canOpenThemTeamPlayers.value;
    if (!canOpen || !teamId || !tournamentId) return;

    overlay
      .create(MatchTeamPlayersModal, {
        props: {
          tournamentId,
          teamId: String(teamId),
          teamName,
        },
      })
      .open();
  };

  const openStatusModal = () => {
    overlay.create(StatusModal, { props: { m: match.value } }).open();
  };

  const { MatchReset, MatchBack } = useMatch();
  const MatchResetREQ = MatchReset();
  const MatchBackREQ = MatchBack();

  const resetConfirmOpen = ref(false);
  const backConfirmOpen = ref(false);

  const isResetPending = computed(() => MatchResetREQ.status.value === "pending");
  const isBackPending = computed(() => MatchBackREQ.status.value === "pending");

  const confirmReset = async () => {
    await MatchResetREQ.fetchREQ(match.value.qydhaGameId);
    if (MatchResetREQ.status.value === "success") {
      resetConfirmOpen.value = false;
    }
    toast.add({
      title: MatchResetREQ.status.value === "success" ? "تم الضبط بنجاح" : "خطأ في الضبط",
      description:
        MatchResetREQ.status.value === "success"
          ? undefined
          : matchManagementErrorDescription(
              MatchResetREQ.error.value,
              "حدث خطأ أثناء إعادة الضبط",
            ),
      color: MatchResetREQ.status.value === "success" ? "success" : "error",
    });
  };

  const confirmBack = async () => {
    await MatchBackREQ.fetchREQ(match.value.qydhaGameId);
    if (MatchBackREQ.status.value === "success") {
      backConfirmOpen.value = false;
    }
    toast.add({
      title: MatchBackREQ.status.value === "success" ? "تم العودة بنجاح" : "خطأ في العودة",
      description:
        MatchBackREQ.status.value === "success"
          ? undefined
          : matchManagementErrorDescription(
              MatchBackREQ.error.value,
              "حدث خطأ أثناء العودة",
            ),
      color: MatchBackREQ.status.value === "success" ? "success" : "error",
    });
  };

  const copyClibboard = async () => {
    try {
      await navigator.clipboard.writeText(`
    id:${match.value.id}
    qydhaGameId: ${match.value.qydhaGameId}
    refereeId: ${match.value.referee?.id}
    `);
      toast.add({
        title: "Copied!",
        description: "Match details copied to clipboard",
        duration: 2000,
      });
    } catch (error) {
      console.error("Failed to copy text to clipboard:", error);
      toast.add({ title: "Error", description: "Failed to copy to clipboard", color: "error" });
    }
  };

  const onEdit = () => {
    overlay.create(EditModal, { props: { match: match.value } }).open();
  };

  const copyStream = async () => {
    const tableId = match.value.tableId;
    if (!tournamentId || !tableId) {
      toast.add({
        title: "Error",
        description: "لا يمكن نسخ رابط البث بدون البطولة والطاولة",
        color: "error",
      });
      return;
    }

    try {
      const base = String(config.public.streamBase).replace(/\/+$/, "");
      const streamUrl = `${base}/tournament/${tournamentId}/${tableId}/`;
      await navigator.clipboard.writeText(streamUrl);
      toast.add({
        title: "Copied!",
        description: "Stream URL copied to clipboard",
        duration: 2000,
      });
    } catch (error) {
      console.error("Failed to copy text to clipboard:", error);
      toast.add({ title: "Error", description: "Failed to copy to clipboard", color: "error" });
    }
  };

  const runAdminAction = (type: MatchActionType) => {
    switch (type) {
      case "edit":
        onEdit();
        break;
      case "reset":
        resetConfirmOpen.value = true;
        break;
      case "back":
        backConfirmOpen.value = true;
        break;
      case "copy":
        copyClibboard();
        break;
      case "copyStream":
        copyStream();
        break;
    }
  };

  const adminActionItems = computed(() => [
    vm.value.adminActions.map((action) => ({
      label: action.label,
      icon: action.icon,
      onSelect: () => runAdminAction(action.type),
    })),
  ]);

  return {
    refereeWarning,
    canUseAdminActions,
    showRefereeIcon,
    canOpenUsTeamPlayers,
    canOpenThemTeamPlayers,
    openTeamPlayers,
    openStatusModal,
    resetConfirmOpen,
    backConfirmOpen,
    isResetPending,
    isBackPending,
    confirmReset,
    confirmBack,
    adminActionItems,
  };
}
