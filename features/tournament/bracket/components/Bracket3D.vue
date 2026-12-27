<template>
  <div class="bracket-3d">
    <div ref="hostEl" class="bracket-3d__host" dir="ltr" />

    <div class="bracket-3d__legend" dir="rtl">
      <span><i :style="{ background: TEAM_COLORS.us }" />الفريق الأول</span>
      <span><i :style="{ background: TEAM_COLORS.them }" />الفريق الثاني</span>
      <span class="bracket-3d__hint">
        {{ dragMode === "pan" ? "اسحب للتنقل، والزر الأيمن للتدوير" : "اسحب للتدوير، والزر الأيمن للتنقل" }}
      </span>
    </div>

    <aside v-if="selectedMatch" class="bracket-3d__panel" dir="rtl" aria-label="تفاصيل المباراة">
      <div class="bracket-3d__panel-bar">
        <UButton
          icon="i-heroicons-chevron-right"
          color="neutral"
          variant="ghost"
          size="sm"
          aria-label="الطاولة السابقة"
          @click="step(-1)"
        />
        <span dir="ltr" class="text-xs font-semibold tabular-nums">{{ selectedIndex + 1 }} / {{ layout.nodes.length }}</span>
        <UButton
          icon="i-heroicons-chevron-left"
          color="neutral"
          variant="ghost"
          size="sm"
          aria-label="الطاولة التالية"
          @click="step(1)"
        />
        <UButton
          icon="i-heroicons-x-mark"
          color="neutral"
          variant="ghost"
          size="sm"
          class="ms-auto"
          aria-label="إغلاق التفاصيل"
          @click="clearSelection"
        />
      </div>
      <MatchNode3D :key="selectedMatch.id" :match="selectedMatch" />
    </aside>

    <div class="bracket-3d__controls" dir="rtl" role="toolbar" aria-label="التحكم في العرض">
      <UButton
        :icon="dragMode === 'pan' ? 'i-heroicons-hand-raised' : 'i-heroicons-arrow-path'"
        color="neutral"
        variant="soft"
        size="sm"
        :label="dragMode === 'pan' ? 'تنقل' : 'تدوير'"
        :title="dragMode === 'pan' ? 'التبديل إلى التدوير' : 'التبديل إلى التنقل'"
        @click="toggleDragMode"
      />
      <UButton
        icon="i-heroicons-plus"
        color="neutral"
        variant="ghost"
        size="sm"
        aria-label="تكبير"
        title="تكبير"
        @click="scene?.zoomBy(0.75)"
      />
      <UButton
        icon="i-heroicons-minus"
        color="neutral"
        variant="ghost"
        size="sm"
        aria-label="تصغير"
        title="تصغير"
        @click="scene?.zoomBy(1.33)"
      />
      <UButton
        icon="i-heroicons-table-cells"
        color="neutral"
        variant="ghost"
        size="sm"
        label="الطاولات"
        @click="step(selectedId ? 1 : 0)"
      />
      <UButton
        icon="i-heroicons-arrows-pointing-out"
        color="neutral"
        variant="ghost"
        size="sm"
        label="عرض الكل"
        @click="resetView"
      />
    </div>
  </div>
</template>

<script lang="ts" setup>
import QydhaLogo from "@/assets/images/qydha-logo.svg";
import type { Group, Match, MatchTeamSummary } from "@/features/tournament/models/group";
import { useTournamentBracketStore } from "~/features/tournament/bracket/stores";
import {
  resolveBracketDirection,
  useLayout,
} from "~/features/tournament/bracket/composables/useLayout";
import {
  SCORE_VISIBLE_STATES,
  buildTeamDisplay,
} from "~/features/tournament/bracket/composables/useMatchNodeShared";
import {
  bracket3DSignature,
  buildBracket3DLayout,
} from "~/features/tournament/bracket/utils/bracket3dLayout";
import {
  TEAM_COLORS,
  type Bracket3DTableData,
} from "~/features/tournament/bracket/utils/bracket3dTextures";
import {
  createBracket3DScene,
  isWebGLAvailable,
} from "~/features/tournament/bracket/composables/useBracket3DScene";
import type { Bracket3DDragMode } from "~/features/tournament/bracket/composables/useBracket3DScene";
import { normalizeMatchState } from "~/features/tournament/match/utils/matchState.utils";
import { MATCH_STATE_CONFIG } from "~/features/tournament/match/config/matchState.config";
import type { DetailTournament } from "~/features/tournament/models/tournament";
import { appKeys } from "~/composables/queryKeys";
import { useAppQuery } from "~/composables/query/useAppQuery";
import { useCanSendGroupNotification } from "~/features/tournament/bracket/composables/useCanSendGroupNotification";
import MatchNode3D from "./MatchNode3D.vue";

const props = defineProps<{ group: Group }>();
const emit = defineEmits<{ unavailable: [] }>();

const tourStore = useTournamentBracketStore();
const { matchesTree, loserMatches, games, myMatchId, myMatchFocusNonce, selectedRound } =
  storeToRefs(tourStore);
const { layoutFromMatchesTree } = useLayout();
const colorMode = useColorMode();

const { $api } = useNuxtApp();
const { can } = usePermissions();
const { canSend: canSendGroupNotification } = useCanSendGroupNotification();
const tournamentId = useRoute().params.id?.toString() || "";
// Shares the dashboard query used by the bracket header.
const { data: tournamentDetail } = useAppQuery<DetailTournament>({
  queryKey: appKeys.tournaments.detail(tournamentId),
  queryFn: () => $api(`/tournaments/${tournamentId}/dashboard`),
  enabled: () =>
    !!tournamentId &&
    (can(PERMISSIONS.rounds.update) || canSendGroupNotification.value),
  retry: false,
});
const tournamentLogo = computed(() => tournamentDetail.value?.tournament?.logoUrl || null);

const hostEl = ref<HTMLElement | null>(null);
const selectedId = ref<string | null>(null);
const dragMode = ref<Bracket3DDragMode>("pan");

function toggleDragMode() {
  dragMode.value = dragMode.value === "pan" ? "rotate" : "pan";
  scene?.setDragMode(dragMode.value);
}
let scene: ReturnType<typeof createBracket3DScene> | null = null;
let lastHandledFocusNonce = 0;

const allMatches = computed(() => tourStore.selectedGroup?.matches ?? []);

const matchesById = computed(
  () => new Map<string, Match>(allMatches.value.map((m) => [String(m.id), m])),
);

const graph = computed(() => {
  if (matchesTree.value === undefined || loserMatches.value === undefined) {
    return { nodes: [], edges: [] };
  }
  const direction = resolveBracketDirection(
    props.group.type,
    games.value.length,
    loserMatches.value.length,
  );
  return layoutFromMatchesTree(
    matchesTree.value,
    loserMatches.value,
    direction,
    false,
    allMatches.value,
  );
});

const signature = computed(() => bracket3DSignature(graph.value.nodes, graph.value.edges));
const layout = computed(() => buildBracket3DLayout(graph.value.nodes, graph.value.edges));

const selectedIndex = computed(() => layout.value.nodes.findIndex((n) => n.id === selectedId.value));
const selectedMatch = computed(() =>
  selectedId.value ? matchesById.value.get(selectedId.value) : undefined,
);

function teamNames(
  match: Match,
  name: string,
  teamId: string,
  qualifyId: string | null,
  team: MatchTeamSummary | null | undefined,
): [string, string] {
  const display = buildTeamDisplay(match, name, teamId, qualifyId);
  const secondary = display.secondary.trim();
  const players = (team?.players ?? []).map((p) => p.name?.trim()).filter(Boolean);
  if (!secondary && players.length >= 2) return [players[0]!, players[1]!];
  return [display.primary, secondary];
}

function teamTitle(team: MatchTeamSummary | null | undefined, names: [string, string]) {
  const title = (team?.name || "").trim();
  if (!title || names.includes(title) || title.includes("|")) return "";
  return title;
}

function sakkaLabel(count: number) {
  if (count <= 0) return "غير محدد";
  if (count === 1) return "صكة واحدة";
  return `${count} صكات`;
}

const tableData = computed(() => {
  const gamesById = new Map(games.value.map((g) => [g.id, g.game]));
  const roundName = selectedRound.value?.name;
  const result = new Map<string, Bracket3DTableData>();
  for (const match of allMatches.value) {
    const id = String(match.id);
    const state = normalizeMatchState(match.state);
    const game = match.qydhaGameId ? gamesById.get(match.qydhaGameId) : undefined;
    const showScore =
      !!game &&
      (SCORE_VISIBLE_STATES.has(state) || SCORE_VISIBLE_STATES.has(normalizeMatchState(game.state)));
    const sakkas = game?.sakkas ?? [];
    const last = sakkas[sakkas.length - 1];
    const count = match.roundGameSettings?.sakkasCount || match.maxSakkasCountFromGame || 0;
    const winner = match.winner?.toLowerCase();
    const us = teamNames(match, match.usTeamName, match.usTeamId, match.matchQualifyUsTeamId, match.usTeam);
    const them = teamNames(match, match.themTeamName, match.themTeamId, match.matchQualifyThemTeamId, match.themTeam);
    result.set(id, {
      id,
      state,
      statusText: MATCH_STATE_CONFIG[state].statusBadgeText,
      table: String(match.tableName || "—"),
      sakkaCount: count,
      sakkaText: sakkaLabel(count),
      us,
      them,
      usTeam: teamTitle(match.usTeam, us),
      themTeam: teamTitle(match.themTeam, them),
      usSeated: !!(match.usTeamName || "").trim(),
      themSeated: !!(match.themTeamName || "").trim(),
      score: showScore ? [game!.usGameScore ?? 0, game!.themGameScore ?? 0] : null,
      sakkaScore: showScore && last ? [last.usSakkaScore ?? 0, last.themSakkaScore ?? 0] : null,
      winner: winner === "us" || winner === "them" ? winner : null,
      dimmed: !!roundName && roundName !== match.roundName,
      requester: tourStore.isRequesterMatch(match.id),
    });
  }
  return result;
});

watch(
  () =>
    allMatches.value
      .filter((m) => m.qydhaGameId && SCORE_VISIBLE_STATES.has(normalizeMatchState(m.state)))
      .map((m) => m.qydhaGameId)
      .join(","),
  (ids) => {
    for (const id of ids.split(",")) {
      if (id) void tourStore.fetchGame(id);
    }
  },
  { immediate: true },
);

function selectTable(id: string, animate = true) {
  if (!scene?.focusTable(id, animate)) return false;
  selectedId.value = id;
  scene.select(id);
  return true;
}

function clearSelection() {
  selectedId.value = null;
  scene?.select(null);
}

function step(delta: number) {
  const nodes = layout.value.nodes;
  if (!nodes.length) return;
  const current = Math.max(selectedIndex.value, 0);
  const next = (current + delta + nodes.length) % nodes.length;
  selectTable(nodes[next]!.id);
}

function resetView() {
  clearSelection();
  scene?.resetView();
}

function focusMyMatch(animate = true) {
  const id = myMatchId.value ? String(myMatchId.value) : "";
  if (!id || myMatchFocusNonce.value <= lastHandledFocusNonce) return false;
  if (!selectTable(id, animate)) return false;
  lastHandledFocusNonce = myMatchFocusNonce.value;
  return true;
}

function syncLayout(animate: boolean) {
  if (!scene) return;
  scene.setLayout(layout.value);
  if (selectedId.value && selectTable(selectedId.value, animate)) return;
  clearSelection();
  if (!focusMyMatch(animate)) scene.resetView(animate);
}

watch(signature, () => syncLayout(true), { flush: "post" });
watch(tableData, (next) => scene?.setData(next));
watch(tournamentLogo, (src) => void scene?.setWallLogo(src));
watch(myMatchFocusNonce, () => focusMyMatch(), { flush: "post" });
watch(
  () => colorMode.value,
  (mode) => scene?.setTheme(mode === "dark"),
);

onMounted(() => {
  if (!hostEl.value || !isWebGLAvailable()) {
    emit("unavailable");
    return;
  }
  try {
    scene = createBracket3DScene(hostEl.value, {
      logoSrc: QydhaLogo,
      onTableClick: (id) => (id ? selectTable(id) : clearSelection()),
      onContextLost: () => emit("unavailable"),
    });
  } catch (error) {
    console.error("Bracket3D init failed", error);
    emit("unavailable");
    return;
  }
  scene.setTheme(colorMode.value === "dark");
  scene.setData(tableData.value);
  syncLayout(false);
  void scene.setWallLogo(tournamentLogo.value);
});

onBeforeUnmount(() => {
  scene?.dispose();
  scene = null;
});
</script>

<style scoped>
.bracket-3d {
  position: relative;
  width: 100%;
  height: calc(100dvh - var(--bracket-header-height, 56px));
  margin-top: var(--bracket-header-height, 56px);
  overflow: hidden;
  background: #eadcc4;
}

:global(.dark .bracket-3d) {
  background: #120e0b;
}

.bracket-3d__host {
  position: absolute;
  inset: 0;
  overflow: hidden;
  touch-action: none;
}

.bracket-3d__legend,
.bracket-3d__controls,
.bracket-3d__panel-bar {
  border: 1px solid #d6cbb8;
  border-radius: 10px;
  background: #fffdf8;
  color: #1c1917;
}

:global(.dark .bracket-3d__legend),
:global(.dark .bracket-3d__controls),
:global(.dark .bracket-3d__panel-bar) {
  border-color: #334155;
  background: #111827;
  color: #f1f5f9;
}

.bracket-3d__legend {
  position: absolute;
  bottom: 16px;
  left: 16px;
  z-index: 5;
  display: flex;
  flex-wrap: wrap;
  max-width: 220px;
  gap: 6px 12px;
  padding: 6px 10px;
  font-size: 12px;
  font-weight: 600;
  pointer-events: none;
}

.bracket-3d__legend span {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.bracket-3d__legend .bracket-3d__hint {
  flex-basis: 100%;
  font-size: 11px;
  font-weight: 500;
  opacity: 0.7;
}

.bracket-3d__legend i {
  width: 10px;
  height: 10px;
  border-radius: 50%;
}

.bracket-3d__panel {
  position: absolute;
  top: 12px;
  right: 12px;
  z-index: 10;
  display: flex;
  width: min(380px, calc(100% - 24px));
  max-height: calc(100% - 80px);
  flex-direction: column;
  gap: 6px;
  overflow-y: auto;
}

.bracket-3d__panel-bar {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 2px 4px;
}

.bracket-3d__controls {
  position: absolute;
  bottom: 16px;
  left: 50%;
  z-index: 10;
  display: flex;
  align-items: center;
  gap: 2px;
  transform: translateX(-50%);
  padding: 4px;
  white-space: nowrap;
}

@media (max-width: 900px) {
  .bracket-3d__legend {
    display: none;
  }
}

@media (min-width: 901px) and (max-width: 1200px) {
  .bracket-3d__legend {
    bottom: 68px;
  }
}

@media (max-width: 640px) {
  .bracket-3d__controls {
    max-width: calc(100% - 16px);
    overflow-x: auto;
  }

  .bracket-3d__panel {
    top: auto;
    right: 12px;
    bottom: 68px;
    max-height: 55%;
  }
}
</style>
