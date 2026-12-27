<template>
  <div
    class="bracket-page flex min-h-screen flex-col"
    :class="{ 'bracket-page--obs': obsMode }"
    :style="{ '--bracket-header-height': `${bracketHeaderHeightPx}px` }"
    :tabindex="obsMode ? -1 : undefined"
  >
    <!-- header -->
    <div v-if="!obsMode" class="shrink-0">
      <BracketPageHeader
        v-if="showOperatorHeader"
        :ref="setBracketHeaderEl"
        :exporting="isBracketExporting"
        @regenerate-final-matches="openFinalGroupRegenerateDrawer"
        @open-start-confirm="openStartTournamentConfirm"
        @edit-round="onEditRoundFromHeader"
        @edit-level-game-settings="openLevelGameSettingsDrawer"
        @finish-tournament="finishTournament"
        @resume-final-group-after-finish="resumeFinalGroupAfterFinish"
        @open-start-confirm-map="openStartTournamentConfirmMap"
        @open-group-notification="openGroupNotificationDrawer"
        @export-bracket="onExportBracket"
      />
      <div
        v-else-if="tourStore.tournament.length > 0"
        :ref="setBracketHeaderEl"
        class="fixed top-0 left-0 right-0 z-50 backdrop-blur-md bg-white/80 dark:bg-gray-950/80 border-b border-gray-200/80 dark:border-gray-800/80 shadow-xs"
      >
        <BracketGroupPills />
      </div>
    </div>

    <!-- logo  and theme toggle button -->
    <ClientOnly class="flex min-h-0 flex-1 flex-col">
      <div v-if="!obsMode" class="bracket-logo-theme">
        <img
          :src="QydhaLogo"
          alt="Qydha logo"
          loading="lazy"
          decoding="async"
          class="bracket-logo"
        />
        <UDropdownMenu
          :items="themeMenuItems"
          :popper="{ placement: 'bottom-start' }"
        >
          <button
            type="button"
            class="theme-toggle-btn mt-2 rounded border px-3 py-1 text-xs font-semibold"
            :class="
              isDark
                ? 'bg-gray-900 text-white border-gray-800'
                : 'bg-white text-gray-900 border-gray-300'
            "
            aria-label="اختيار الثيم"
          >
            <span class="inline-flex items-center gap-1">
              <template v-if="isDark">🌙</template>
              <template v-else>☀️</template>
              <UIcon
                name="i-heroicons-chevron-down-20-solid"
                class="size-3.5 opacity-70"
              />
            </span>
          </button>
        </UDropdownMenu>
        <div
          v-if="canShowBracket"
          class="bracket-view-toggle mt-2"
          role="group"
          aria-label="طريقة عرض الخريطة"
        >
          <button
            type="button"
            :aria-pressed="!is3DView"
            @click="setView('2d')"
          >
            2D
          </button>
          <button
            type="button"
            :aria-pressed="is3DView"
            @click="setView('3d')"
          >
            3D
          </button>
        </div>
        <UButton
          v-if="tourStore.myMatchId"
          color="primary"
          variant="solid"
          size="xs"
          class="mt-2 w-20 justify-center px-1 text-center leading-tight"
          icon="i-heroicons-map-pin"
          @click="tourStore.goToMyMatch()"
        >
          مباراتي
        </UButton>
      </div>

      <!-- OBS: admin-only export (header is hidden in overlay mode) -->
      <div v-else-if="canExportInObs" class="bracket-obs-export">
        <UDropdownMenu
          :items="obsExportMenuItems"
          :popper="{ placement: 'bottom-start' }"
        >
          <UButton
            icon="i-heroicons-arrow-down-tray"
            color="neutral"
            variant="soft"
            size="xs"
            label="تصدير"
            :loading="isBracketExporting"
            :disabled="isBracketExporting"
          />
        </UDropdownMenu>
      </div>

      <!-- loading → bracket → unavailable -->
      <div
        v-if="isBracketLoading"
        class="flex flex-1 flex-col items-center justify-center"
      >
        <AppLoadingState size="lg" />
      </div>
      <div
        v-else-if="canShowBracket"
        class="bracket-page__bracket-wrap relative min-h-0 w-full flex-1"
      >
        <template v-if="is3DView">
          <Bracket3D
            :group="tourStore.selectedGroup!.data"
            @unavailable="on3DUnavailable"
          />
          <div v-if="exportMountActive" class="bracket-export-mount" aria-hidden="true" inert>
            <Bracket
              ref="bracketRef"
              :group="tourStore.selectedGroup!.data"
            />
          </div>
        </template>
        <Bracket
          v-else
          ref="bracketRef"
          :group="tourStore.selectedGroup!.data"
          :obs-mode="obsMode"
        />
      </div>
      <div
        v-else
        class="flex flex-1 flex-col items-center justify-center"
      >
        <UIcon
          name="i-heroicons-exclamation-triangle"
          class="text-4xl text-warning-500"
        />
        <h1 class="text-2xl font-bold">لا يمكن عرض الخريطة حاليا</h1>
        <p class="text-gray-500">يجب عليك ان تنتظر ان يبدأ المباريات</p>
      </div>
    </ClientOnly>

    <template v-if="!obsMode">
      <UpdateRoundDrawer
        v-if="can(PERMISSIONS.rounds.update)"
        ref="updateRoundDrawer"
        :round="roundBeingEdited"
        :tour-id="tourid"
        :group-id="tourStore.selectedGroup?.data.id || ''"
      />

      <UpdateLevelGameSettingsDrawer
        v-if="can(PERMISSIONS.rounds.update)"
        ref="levelGameSettingsDrawer"
        :tour-id="tourid"
        :stage-id="tourStore.selectedGroup?.data.stageId || ''"
      />

      <GroupNotificationDrawer
        v-if="canSendGroupNotification"
        ref="groupNotificationDrawer"
        :tournament-id="tourid"
        :group="tourStore.selectedGroup?.data ?? null"
        :groups="bracketGroups"
      />

      <CreateMatchDrawer
        v-if="can(PERMISSIONS.matches.create) && tourStore.selectedGroup"
        :key="tourStore.selectedGroup.data.id"
        ref="createMatchDrawer"
        :group="tourStore.selectedGroup.data"
        drawer-title="إعادة إنشاء مباريات النهائي"
        drawer-subtitle="اضبط الطاولات والمدة والإعدادات ثم احفظ — المجموعة:"
        @success="onCreateMatchDrawerSuccess"
      />

      <AppConfirmModal
        v-model:open="startTournamentConfirmOpen"
        v-bind="startTournamentConfirm"
        :loading="isStartFinalGroupPending"
        @confirm="confirmAndStartTournament"
      />

      <AppConfirmModal
        v-model:open="startTournamentConfirmMapOpen"
        v-bind="approvePlanConfirm"
        :loading="isStartFinalGroupPending"
        @confirm="confirmAndStartTournamentMap"
      />
    </template>
  </div>
</template>

<script lang="ts" setup>
import {
  GroupType,
  type RoundGroupDetails,
} from "~/features/tournament/models/group";
import { useTournamentBracketStore } from "~/features/tournament/bracket/stores";
import {
  Bracket,
  BracketPageHeader,
  BracketGroupPills,
  GroupNotificationDrawer,
} from "~/features/tournament/bracket/components";
import UpdateRoundDrawer from "~/features/tournament/group/components/Round/UpdateRoundDrawer.vue";
import UpdateLevelGameSettingsDrawer from "~/features/tournament/group/components/Round/UpdateLevelGameSettingsDrawer.vue";
import CreateMatchDrawer from "~/features/tournament/group/components/CreateMatchDrawer.vue";
import QydhaLogo from "@/assets/images/qydha-logo.svg";
import AppLoadingState from "~/components/App/AppLoadingState.vue";
import {
  approvePlanConfirm,
  startTournamentConfirm,
} from "~/features/tournament/detail/components/shared/phaseConfirmDialogs";
import type { DropdownMenuItem } from "@nuxt/ui";
import { useCanSendGroupNotification } from "~/features/tournament/bracket/composables/useCanSendGroupNotification";
import type { BracketExportFormat } from "~/features/tournament/bracket/composables/useExportBracket";
import { GroupState } from "~/features/tournament/models/group";
import { useStartFinalGroupTournament } from "~/features/tournament/detail/composables/api/useStartFinalGroupTournament";
import { useFinishTournament } from "~/features/tournament/detail/composables/api/useFinishTournament";
import { useResumeFinalGroupAfterFinish } from "~/features/tournament/detail/composables/api/useResumeFinalGroupAfterFinish";
import { useApproveTournamentPlan } from "~/features/tournament/detail/composables/api/useApproveTournamentPlan";

definePageMeta({
  layout: "custom",
  public: true,
});

useHead({
  title: "خريطة البطولة",
  meta: [{ name: "description", content: "خريطة البطولة" }],
});

const Bracket3D = defineAsyncComponent({
  loader: () => import("~/features/tournament/bracket/components/Bracket3D.vue"),
  loadingComponent: defineComponent({
    setup: () => () =>
      h("div", { class: "flex min-h-screen items-center justify-center" }, [
        h(AppLoadingState, { size: "lg" }),
      ]),
  }),
  delay: 0,
  onError: (_error, _retry, fail) => {
    fail();
    on3DUnavailable();
  },
});

const VIEW_QUERY = "view";
const OBS_MODE_QUERY = "obsMode";
const THEME_QUERY = "theme";
const BRACKET_OBS_THEME_KEY = "bracket-overlay-theme";

type BracketTheme = "dark" | "light";

function parseObsModeQuery(value: unknown): boolean {
  if (value === true || value === 1) return true;
  if (value === false || value === 0) return false;
  if (Array.isArray(value)) return parseObsModeQuery(value[0]);
  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();
    if (normalized === "true" || normalized === "1" || normalized === "yes")
      return true;
    if (normalized === "false" || normalized === "0" || normalized === "no")
      return false;
  }
  return false;
}

function parseThemeQuery(value: unknown): BracketTheme | null {
  if (Array.isArray(value)) return parseThemeQuery(value[0]);
  if (typeof value !== "string") return null;
  const normalized = value.trim().toLowerCase();
  if (normalized === "dark" || normalized === "light") return normalized;
  return null;
}

const route = useRoute();
const router = useRouter();
const tourid = route.params.id?.toString() || "";

/** `true` when ?obsMode=true (OBS overlay). `false` otherwise (normal page). */
const obsMode = computed<boolean>(() =>
  parseObsModeQuery(route.query[OBS_MODE_QUERY]),
);

const is3DView = computed(
  () => !obsMode.value && route.query[VIEW_QUERY] === "3d",
);

function setView(view: "2d" | "3d") {
  if ((view === "3d") === is3DView.value) return;
  void router.replace({
    path: route.path,
    query: { ...route.query, [VIEW_QUERY]: view === "3d" ? "3d" : undefined },
  });
}

const colorMode = useColorMode();
const isDark = computed(() => colorMode.value === "dark");

function applyTheme(theme: BracketTheme) {
  if (colorMode?.forced) return;
  colorMode.preference = theme;
}

function setTheme(theme: BracketTheme) {
  if (colorMode?.forced) return;
  applyTheme(theme);
}

function goToObsMode(theme: BracketTheme) {
  if (!import.meta.client) return;
  localStorage.setItem(BRACKET_OBS_THEME_KEY, theme);
  const resolved = router.resolve({
    path: route.path,
    query: {
      ...route.query,
      [VIEW_QUERY]: undefined,
      [OBS_MODE_QUERY]: "true",
      [THEME_QUERY]: theme,
    },
  });
  window.open(resolved.href, "_blank", "noopener,noreferrer");
}

const { can } = usePermissions();
const { canSend: canSendGroupNotification } = useCanSendGroupNotification();

const showOperatorHeader = computed(
  () => can(PERMISSIONS.rounds.update) || canSendGroupNotification.value,
);

const canUseObsMode = computed(
  () => can(PERMISSIONS.obs.use),
);

const canExportInObs = computed(
  () => obsMode.value && can(PERMISSIONS.bracket.export) && canShowBracket.value,
);

const obsExportMenuItems = computed<DropdownMenuItem[][]>(() => [
  [
    {
      label: "PNG",
      icon: "i-heroicons-photo",
      onSelect: () => onExportBracket("png"),
    },
    {
      label: "JPG",
      icon: "i-heroicons-photo",
      onSelect: () => onExportBracket("jpg"),
    },
    {
      label: "PDF",
      icon: "i-heroicons-document",
      onSelect: () => onExportBracket("pdf"),
    },
  ],
]);

const themeMenuItems = computed<DropdownMenuItem[][]>(() => {
  const items: DropdownMenuItem[][] = [
    [
      {
        label: "فاتح",
        icon: "i-heroicons-sun-20-solid",
        onSelect: () => setTheme("light"),
      },
      {
        label: "داكن",
        icon: "i-heroicons-moon-20-solid",
        onSelect: () => setTheme("dark"),
      },
    ],
  ];

  if (canUseObsMode.value) {
    items.push([
      {
        label: "OBS فاتح",
        icon: "i-heroicons-tv",
        onSelect: () => goToObsMode("light"),
      },
      {
        label: "OBS داكن",
        icon: "i-heroicons-tv",
        onSelect: () => goToObsMode("dark"),
      },
    ]);
  }

  return items;
});

watch(
  () => route.query[THEME_QUERY],
  (raw) => {
    const theme = parseThemeQuery(raw);
    if (theme) applyTheme(theme);
  },
  { immediate: true },
);

const tourStore = useTournamentBracketStore();
const bracketGroups = computed(
  () => tourStore.tournament.map((entry) => entry.data),
);

const BRACKET_VISIBLE_GROUP_STATES = new Set<GroupState>([
  GroupState.MatchesGenerated,
  GroupState.MatchesRunning,
  GroupState.MatchesFinished,
  GroupState.WaitingMatchesStarting,
]);

const canShowBracket = computed(() => {
  if (tourStore.isBracketLoading) return false;
  if (!tourStore.selectedGroup) return false;

  const hasMatches = (tourStore.selectedGroup.matches?.length ?? 0) > 0;
  if (!hasMatches) return false;

  const groupState = tourStore.selectedGroup.data.state;

  return (
    BRACKET_VISIBLE_GROUP_STATES.has(groupState) ||
    can(PERMISSIONS.groups.viewAll)
  );
});

const isBracketLoading = computed(() => tourStore.isBracketLoading);

const toast = useToast();
const createMatchDrawer =
  useTemplateRef<InstanceType<typeof CreateMatchDrawer>>("createMatchDrawer");
const startFinalGroupTournamentReq = useStartFinalGroupTournament(tourid);
const startTournamentConfirmOpen = ref(false);

const isStartFinalGroupPending = computed(
  () => startFinalGroupTournamentReq.pending.value,
);

const openStartTournamentConfirm = () => {
  if (tourStore.selectedGroup?.data.type !== GroupType.Final) return;
  startTournamentConfirmOpen.value = true;
};

const confirmAndStartTournament = async () => {
  await startFinalGroupTournamentReq.fetchREQ();
  if (startFinalGroupTournamentReq.status.value === "success") {
    toast.add({
      title: "تم بدء المباريات في المجموعة النهائية",
      description: "تم بدء المباريات في المجموعة النهائية بنجاح",
      color: "success",
    });
    startTournamentConfirmOpen.value = false;
    await tourStore.refreshBracket(tourid);
  } else {
    const err = startFinalGroupTournamentReq.error.value as
      | { message?: string }
      | null
      | undefined;
    toast.add({
      title: "تعذّر بدء البطولة",
      description: err?.message ?? "تحقق من الاتصال وحاول مرة أخرى.",
      color: "error",
    });
  }
};
onMounted(async () => {
  await tourStore.initStore();
});

const openFinalGroupRegenerateDrawer = () => {
  if (tourStore.selectedGroup?.data.type !== GroupType.Final) return;
  const d = createMatchDrawer.value;
  if (d) d.open = true;
};

const onCreateMatchDrawerSuccess = async () => {
  await tourStore.refreshBracket(tourid);
};

const finishReq = useFinishTournament();
const finishTournament = async () => {
  await finishReq.fetchREQ(tourid);
  if (finishReq.status.value == "success") {
    toast.add({
      title: "تم انهاء البطولة",
      description: "تم انهاء البطولة بنجاح",
      color: "success",
    });
    await tourStore.refreshBracket(tourid);
  } else {
    toast.add({
      title: "تعذّر انهاء البطولة",
      description: "لا يمكن انهاء البطولة الا بعد انهاء كل المباريات  ",
      color: "error",
    });
  }
};

const resumeReq = useResumeFinalGroupAfterFinish();
const resumeFinalGroupAfterFinish = async () => {
  await resumeReq.fetchREQ(tourid);
  if (resumeReq.status.value == "success") {
    toast.add({
      title: "تم استكمال البطولة",
      description: "تم استكمال البطولة بنجاح",
      color: "success",
    });
    await tourStore.refreshBracket(tourid);
  } else {
    const err = resumeReq.error.value as
      | { message?: string }
      | null
      | undefined;
    toast.add({
      title: "تعذّر استكمال البطولة",
      description: err?.message ?? "تحقق من الاتصال وحاول مرة أخرى.",
      color: "error",
    });
  }
};

const startTournamentConfirmMapOpen = ref(false);

const openStartTournamentConfirmMap = () => {
  if (tourStore.selectedGroup?.data.type !== GroupType.Final) return;
  startTournamentConfirmMapOpen.value = true;
};

const approveReq = useApproveTournamentPlan();
const confirmAndStartTournamentMap = async () => {
  await approveReq.fetchREQ(tourid);
  if (approveReq.status.value === "success") {
    toast.add({
      title: "تمت الموافقة على مخطط البطولة",
      color: "success",
    });
    startTournamentConfirmMapOpen.value = false;
    await tourStore.refreshBracket(tourid);
  } else {
    toast.add({
      title: "تعذّرت الموافقة على المخطط",
      color: "error",
    });
  }
};

const roundBeingEdited = ref<RoundGroupDetails["rounds"][0] | null>(null);
const updateRoundDrawer = useTemplateRef("updateRoundDrawer");
const levelGameSettingsDrawer = useTemplateRef("levelGameSettingsDrawer");
const groupNotificationDrawer = useTemplateRef("groupNotificationDrawer");
const bracketRef = useTemplateRef<{
  exportBracket: (format: BracketExportFormat) => void;
  exporting: boolean | Ref<boolean>;
}>("bracketRef");

const exportMountActive = ref(false);

const isBracketExporting = computed(() => {
  if (exportMountActive.value) return true;
  const exposed = bracketRef.value?.exporting;
  if (typeof exposed === "boolean") return exposed;
  return !!exposed?.value;
});

function isFlowExporting() {
  const exposed = bracketRef.value?.exporting;
  if (typeof exposed === "boolean") return exposed;
  return !!exposed?.value;
}

function on3DUnavailable() {
  setView("2d");
  toast.add({
    title: "تعذّر تشغيل العرض ثلاثي الأبعاد",
    description: "تم الرجوع إلى العرض العادي.",
    color: "warning",
  });
}

async function exportFrom3D(format: BracketExportFormat) {
  if (exportMountActive.value) return;
  exportMountActive.value = true;
  try {
    await nextTick();
    // Give the off-screen flow time to measure and fit its nodes.
    await new Promise((resolve) => setTimeout(resolve, 700));
    bracketRef.value?.exportBracket(format);
    while (isFlowExporting()) {
      await new Promise((resolve) => setTimeout(resolve, 150));
    }
  } finally {
    exportMountActive.value = false;
  }
}

function onExportBracket(format: BracketExportFormat) {
  if (is3DView.value) {
    void exportFrom3D(format);
    return;
  }
  // Fire-and-forget — export runs as a background job inside Bracket.
  bracketRef.value?.exportBracket(format);
}

const openGroupNotificationDrawer = () => {
  if (groupNotificationDrawer.value) {
    groupNotificationDrawer.value.open = true;
  }
};

const DEFAULT_BRACKET_HEADER_HEIGHT_PX = 56;
const bracketHeaderHeightPx = ref(DEFAULT_BRACKET_HEADER_HEIGHT_PX);
let bracketHeaderObserver: ResizeObserver | null = null;

function unwrapHeaderEl(el: unknown): HTMLElement | null {
  if (el instanceof HTMLElement) return el;
  if (
    el &&
    typeof el === "object" &&
    "$el" in el &&
    (el as { $el: unknown }).$el instanceof HTMLElement
  ) {
    return (el as { $el: HTMLElement }).$el;
  }
  return null;
}

function setBracketHeaderEl(el: unknown) {
  bracketHeaderObserver?.disconnect();
  bracketHeaderObserver = null;

  const node = unwrapHeaderEl(el);
  if (!node || !import.meta.client) return;

  const syncHeight = () => {
    bracketHeaderHeightPx.value = Math.max(
      DEFAULT_BRACKET_HEADER_HEIGHT_PX,
      Math.ceil(node.getBoundingClientRect().height),
    );
  };

  bracketHeaderObserver = new ResizeObserver(syncHeight);
  bracketHeaderObserver.observe(node);
  syncHeight();
}

const onEditRoundFromHeader = (round: RoundGroupDetails["rounds"][0]) => {
  roundBeingEdited.value = round;
  if (updateRoundDrawer.value) {
    updateRoundDrawer.value.open = true;
  }
};

const openLevelGameSettingsDrawer = () => {
  if (levelGameSettingsDrawer.value) {
    levelGameSettingsDrawer.value.open = true;
  }
};

function applyObsDocumentClass(active: boolean) {
  if (!import.meta.client) return;
  document.documentElement.classList.toggle("bracket-obs", active);
}

watch(obsMode, (active) => applyObsDocumentClass(active), { immediate: true });

onUnmounted(() => {
  applyObsDocumentClass(false);
  tourStore.closeConnection();
  bracketHeaderObserver?.disconnect();
  bracketHeaderObserver = null;
});
</script>

<style scoped>
.bracket-page__bracket-wrap :deep(.bracket-container),
.bracket-page__bracket-wrap :deep(.bracket-flow) {
  width: 100%;
  height: 100%;
  min-height: 100vh;
}

.bracket-logo-theme {
  position: absolute;
  top: calc(var(--bracket-header-height, 56px) + 8px);
  left: 16px;
  z-index: 20;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
}

.bracket-logo {
  width: 80px;
  pointer-events: none;
}

.theme-toggle-btn {
  transition: background 0.2s, color 0.2s;
  outline: none;
  cursor: pointer;
  width: 80px;
  direction: rtl;
}

.theme-toggle-btn:focus {
  box-shadow: 0 0 0 2px #f59e0b66;
}

.bracket-view-toggle {
  display: grid;
  width: 80px;
  grid-template-columns: 1fr 1fr;
  overflow: hidden;
  border: 1px solid #d1d5db;
  border-radius: 4px;
  background: #ffffff;
  color: #111827;
  direction: ltr;
}

:global(.dark .bracket-view-toggle) {
  border-color: #1f2937;
  background: #111827;
  color: #ffffff;
}

.bracket-view-toggle button {
  padding: 4px 0;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}

.bracket-view-toggle button[aria-pressed="true"] {
  background: var(--ui-primary);
  color: #111827;
}

.bracket-export-mount {
  position: fixed;
  top: 0;
  left: -200vw;
  width: 100vw;
  height: 100vh;
  pointer-events: none;
}

.bracket-page--obs {
  background: transparent !important;
}

.bracket-page--obs .bracket-page__bracket-wrap {
  background: transparent !important;
}

.bracket-page--obs .bracket-page__bracket-wrap :deep(.bracket-container),
.bracket-page--obs .bracket-page__bracket-wrap :deep(.bracket-flow) {
  min-height: 100vh;
  height: 100vh;
  background: transparent !important;
}

/* Compact admin export control — outside Vue Flow capture target */
.bracket-obs-export {
  position: fixed;
  top: 8px;
  left: 8px;
  z-index: 40;
  opacity: 0.35;
  transition: opacity 0.15s ease;
}

.bracket-obs-export:hover,
.bracket-obs-export:focus-within {
  opacity: 1;
}
</style>

<style>
/* OBS overlay: transparent page chrome for browser source (light + dark) */
html.bracket-obs,
html.bracket-obs body {
  background: transparent !important;
  background-color: transparent !important;
}

html.bracket-obs #__nuxt,
html.bracket-obs #__nuxt > div,
html.bracket-obs [data-vaul-drawer-wrapper],
html.bracket-obs main {
  background: transparent !important;
  background-color: transparent !important;
}
</style>
