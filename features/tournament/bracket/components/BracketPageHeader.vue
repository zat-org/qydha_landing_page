<template>
  <div class="fixed top-0 left-0 right-0 z-50 flex flex-col backdrop-blur-md bg-white/80 dark:bg-gray-950/80 border-b border-gray-200/80 dark:border-gray-800/80 shadow-xs">
    <BracketGroupPills />

    <!-- Admin actions and rounds toolbar -->
    <div
      v-if="tourStore.selectedGroup && (canAccessRounds || canSendGroupNotification || canSeeWithdrawPanel || canExport)"
      class="flex flex-wrap items-center justify-between gap-2 border-t border-gray-200/60 dark:border-gray-800/60 px-3 py-1.5 bg-gray-50/70 dark:bg-gray-900/40"
    >
      <!-- Action buttons -->
      <div class="flex flex-wrap items-center gap-1.5">
        <GroupWithdrawSummary v-if="canSeeWithdrawPanel" :counts="withdrawCounts" />
        <UDropdownMenu
          v-if="canExport"
          :items="exportMenuItems"
          :popper="{ placement: 'bottom-start' }"
        >
          <UButton
            icon="i-heroicons-arrow-down-tray"
            color="neutral"
            variant="soft"
            size="xs"
            label="تصدير الخريطة"
            :loading="exporting"
            :disabled="exporting"
          />
        </UDropdownMenu>
        <UButton
          v-if="canSendGroupNotification"
          icon="i-heroicons-bell"
          color="primary"
          variant="soft"
          size="xs"
          label="إشعار اللاعبين"
          @click="emit('open-group-notification')"
        />

        <UButton
          v-if="showRegenerateFinalMatchesButton"
          icon="i-mdi-refresh"
          color="primary"
          variant="soft"
          size="xs"
          label="إعادة إنشاء المباريات"
          :title="!isFinalGroupSelected ? 'متاح للمجموعة النهائية فقط' : undefined"
          :disabled="!isFinalGroupSelected"
          @click="emit('regenerate-final-matches')"
        />

        <UButton
          v-if="showRegenerateFinalMatchesButton"
          label="التأكيد على الخريطة"
          icon="i-mdi-play-circle"
          size="xs"
          color="primary"
          variant="solid"
          :title="!isFinalGroupSelected ? 'متاح للمجموعة النهائية فقط' : undefined"
          :disabled="!isFinalGroupSelected"
          @click="emit('open-start-confirm-map')"
        />

        <UButton
          v-if="showStartTournamentCta"
          label="بدء البطولة"
          icon="i-mdi-play"
          size="xs"
          color="primary"
          variant="solid"
          :title="!isFinalGroupSelected ? 'متاح للمجموعة النهائية فقط' : undefined"
          :disabled="!isFinalGroupSelected"
          @click="emit('open-start-confirm')"
        />

        <UButton
          v-if="showFinishTournamentCta"
          label="إنهاء البطولة"
          icon="i-mdi-check"
          size="xs"
          color="primary"
          variant="solid"
          :title="!isFinalGroupSelected ? 'متاح للمجموعة النهائية فقط' : undefined"
          :disabled="!isFinalGroupSelected"
          @click="emit('finish-tournament')"
        />

        <UButton
          v-if="showResumeFinalGroupAfterFinishCta"
          label="استكمال البطولة"
          icon="i-mdi-play"
          size="xs"
          color="primary"
          variant="solid"
          :title="!isFinalGroupSelected ? 'متاح للمجموعة النهائية فقط' : undefined"
          :disabled="!isFinalGroupSelected"
          @click="emit('resume-final-group-after-finish')"
        />
      </div>

      <!-- Rounds filter + level settings -->
      <div
        v-if="canAccessRounds"
        class="flex items-center gap-1.5 mr-auto"
      >
        <template v-if="tourStore.rounds && tourStore.rounds.length > 0">
          <USelectMenu
            v-model="selectedRoundId"
            :items="tourStore.rounds"
            label-key="name"
            value-key="id"
            size="xs"
            :search-attributes="['name']"
            class="w-48"
            :placeholder="tourStore.selectedRound?.name || 'اختر الجولة'"
            @update:model-value="onRoundSelected"
          />

          <UButton
            icon="i-heroicons-pencil"
            color="warning"
            variant="soft"
            size="xs"
            :disabled="!canEditSelectedRound"
            @click="openSelectedRoundEdit"
          >
            تعديل
          </UButton>

          <UButton
            icon="i-heroicons-x-mark"
            color="neutral"
            variant="soft"
            size="xs"
            :disabled="!tourStore.selectedRound"
            @click="clearRoundSelection"
          >
            مسح
          </UButton>
        </template>

        <UButton
          icon="i-mdi-tune-variant"
          color="primary"
          variant="soft"
          size="xs"
          label="إعدادات المستويات"
          :disabled="!tourStore.selectedGroup?.data.stageId"
          @click="emit('edit-level-game-settings')"
        />
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { GroupType, type RoundGroupDetails } from "~/features/tournament/models/group";
import { useTournamentBracketStore } from "~/features/tournament/bracket/stores";
import { useMyAuthStore } from "~/store/Auth";
import { useTournamentPhaseStore } from "~/store/tournamentPhase";
import {
  canShowRegenerateFinalMatches,
  finishAction,
  resumeAction,
  startAction,
} from "~/features/tournament/phase/phaseActions";
import { useSingleTournament } from "~/features/tournament/detail/composables/api/useSingleTournament";
import BracketGroupPills from "./BracketGroupPills.vue";
import GroupWithdrawSummary from "./GroupWithdrawSummary.vue";
import { useCanSendGroupNotification } from "~/features/tournament/bracket/composables/useCanSendGroupNotification";
import { useGroupWithdrawSummary } from "~/features/tournament/bracket/composables/useGroupWithdrawSummary";
import type { BracketExportFormat } from "~/features/tournament/bracket/composables/useExportBracket";
import type { DropdownMenuItem } from "@nuxt/ui";

const emit = defineEmits<{
  "regenerate-final-matches": [];
  "open-start-confirm": [];
  "edit-round": [round: RoundGroupDetails["rounds"][0]];
  "edit-level-game-settings": [];
  "finish-tournament": [];
  "resume-final-group-after-finish": [];
  "open-start-confirm-map": [];
  "open-group-notification": [];
  "export-bracket": [format: BracketExportFormat];
}>();

const props = defineProps<{
  exporting?: boolean;
}>();

const exporting = computed(() => !!props.exporting);

const userStore = useMyAuthStore();
const { globalPermissions } = storeToRefs(userStore);
const { can } = usePermissions();
const canExport = computed(() => can(PERMISSIONS.bracket.export));
const phaseStore = useTournamentPhaseStore();

const tourStore = useTournamentBracketStore();
const route = useRoute();
const tourid = route.params.id?.toString() || '';
const getTourRequest = await useSingleTournament().getSingelTournament(tourid);
const tour = computed(() => getTourRequest.data.value);

watch(
  [tour, globalPermissions],
  ([nextTour, permissions]) => {
    if (nextTour) phaseStore.syncFromTour(nextTour, permissions);
  },
  { immediate: true },
);

const { canSend: canSendGroupNotification } = useCanSendGroupNotification();
const { canSeeWithdrawPanel, counts: withdrawCounts } = useGroupWithdrawSummary();

const canAccessRounds = computed(() => can(PERMISSIONS.rounds.update));

const isFinalGroupSelected = computed(
  () => tourStore.selectedGroup?.data.type === GroupType.Final,
);

const showRegenerateFinalMatchesButton = computed(() =>
  canShowRegenerateFinalMatches(phaseStore.context),
);

const showStartTournamentCta = computed(() =>
  startAction.canExecute(phaseStore.context),
);

const showFinishTournamentCta = computed(() =>
  finishAction.canExecute(phaseStore.context),
);

const showResumeFinalGroupAfterFinishCta = computed(() =>
  resumeAction.canExecute(phaseStore.context),
);

const selectedRoundId = ref<string | undefined>(tourStore.selectedRound?.id);

watch(
  () => tourStore.selectedRound?.id,
  (id) => {
    selectedRoundId.value = id;
  },
);

const onRoundSelected = (id?: string) => {
  if (!id) return;
  tourStore.handleRoundSelection(id);
};

const clearRoundSelection = () => {
  if (tourStore.selectedRound?.id) {
    tourStore.handleRoundSelection(tourStore.selectedRound.id);
  }
  selectedRoundId.value = undefined;
};

const canEditSelectedRound = computed(() => {
  return Boolean(
    canAccessRounds.value &&
    tourStore.selectedGroup &&
    tourStore.selectedRound?.id
  );
});

const openSelectedRoundEdit = () => {
  const roundId = tourStore.selectedRound?.id;
  if (!roundId) return;
  const round = tourStore.rounds.find((r) => r.id === roundId) || null;
  if (!round || !tourStore.selectedGroup) return;
  emit("edit-round", round);
};

const exportMenuItems = computed<DropdownMenuItem[][]>(() => [
  [
    {
      label: "PNG",
      icon: "i-heroicons-photo",
      onSelect: () => emit("export-bracket", "png"),
    },
    {
      label: "JPG",
      icon: "i-heroicons-photo",
      onSelect: () => emit("export-bracket", "jpg"),
    },
    {
      label: "PDF",
      icon: "i-heroicons-document",
      onSelect: () => emit("export-bracket", "pdf"),
    },
  ],
]);
</script>
