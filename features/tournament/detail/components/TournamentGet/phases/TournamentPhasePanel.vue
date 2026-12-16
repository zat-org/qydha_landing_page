<template>
  <TournamentPhaseContent
    :heading="phaseConfig.ui.heading"
    :description="phaseConfig.ui.description"
    :alert="phaseConfig.ui.alert"
  >
    <UButton
      v-for="action in visibleActions"
      :key="action.id"
      :label="action.label"
      :icon="action.icon"
      size="lg"
      :variant="action.variant ?? 'solid'"
      :color="action.color ?? 'primary'"
      class="w-full min-h-12 justify-center sm:w-auto"
      :loading="pendingByAction[action.id]"
      block
      @click="runAction(action)"
    />

    <AppConfirmModal
      v-model:open="approveConfirmOpen"
      v-bind="approvePlanConfirm"
      :loading="approvePending"
      @confirm="confirmApprovePlan"
    />

    <AppConfirmModal
      v-model:open="startConfirmOpen"
      v-bind="startTournamentConfirm"
      :loading="startPending"
      @confirm="confirmStart"
    />

    <GenerateQualificationBracketsDrawer
      v-model:open="qualGenerateOpen"
      :tournament-id="context.tournamentId"
      :is-regenerate="isRegenerateQual"
      @success="onPhaseRefreshed"
    />

    <CreateMatchDrawer
      v-if="finalGroup && showFinalMatchDrawer"
      ref="finalCreateMatchDrawer"
      :group="finalGroup"
      @success="onPhaseRefreshed"
    />
  </TournamentPhaseContent>

  <TournamentLifecyclePanel
    :tournament-id="context.tournamentId"
    :lifecycle="phaseConfig.lifecycle"
    :summary="summary"
  />
</template>

<script lang="ts" setup>
import {
  approvePlanConfirm,
  startTournamentConfirm,
} from "../../shared/phaseConfirmDialogs";
import GenerateQualificationBracketsDrawer from "~/features/tournament/detail/components/GenerateQualificationBracketsDrawer.vue";
import CreateMatchDrawer from "~/features/tournament/group/components/CreateMatchDrawer.vue";
import TournamentPhaseContent from "./TournamentPhaseContent.vue";
import TournamentLifecyclePanel from "../lifecycle/TournamentLifecyclePanel.vue";
import { TournamentDetailedState } from "~/features/tournament/models/tournament";
import type {
  PhaseAction,
  PhaseStateConfig,
  TournamentPhaseContext,
} from "~/features/tournament/detail/types/phase.types";
import type { TournamentLifecycleSummary } from "~/features/tournament/detail/composables/logic/useTournamentLifecycleSummary";
import { useTournamentPhaseActions } from "~/features/tournament/detail/composables/logic/useTournamentPhaseActions";

const props = defineProps<{
  context: TournamentPhaseContext;
  phaseConfig: PhaseStateConfig;
  visibleActions: PhaseAction[];
  summary: TournamentLifecycleSummary;
}>();

const emit = defineEmits<{ refreshed: [] }>();

const isRegenerateQual = computed(
  () =>
    props.context.detailedState ===
    TournamentDetailedState.ManagingQualificationStageBrackets,
);

const finalGroup = computed(() => unref(props.summary.finalGroup));

/** Mount drawer only when opening — avoids tables/places prefetch on detail. */
const showFinalMatchDrawer = ref(false);

const finalCreateMatchDrawer =
  useTemplateRef<InstanceType<typeof CreateMatchDrawer>>("finalCreateMatchDrawer");

const {
  approveConfirmOpen,
  startConfirmOpen,
  qualGenerateOpen,
  finalGenerateOpen,
  approvePending,
  startPending,
  pendingByAction,
  runAction,
  confirmApprovePlan,
  confirmStart,
} = useTournamentPhaseActions(props.context.tournamentId, () =>
  onPhaseRefreshed(),
);

watch(finalGenerateOpen, async (open) => {
  if (!open) return;
  if (!finalGroup.value) {
    useToast().add({
      title: "المجموعة النهائية غير متاحة",
      description: "تأكد من إنشاء المجموعة النهائية ثم أعد المحاولة.",
      color: "warning",
    });
    finalGenerateOpen.value = false;
    return;
  }
  showFinalMatchDrawer.value = true;
  await nextTick();
  if (finalCreateMatchDrawer.value) {
    finalCreateMatchDrawer.value.open = true;
  }
  finalGenerateOpen.value = false;
});

watch(
  () => finalCreateMatchDrawer.value?.open,
  (open) => {
    if (open === false) {
      finalGenerateOpen.value = false;
      showFinalMatchDrawer.value = false;
    }
  },
);

async function onPhaseRefreshed() {
  await props.summary.refresh();
  emit("refreshed");
}
</script>
