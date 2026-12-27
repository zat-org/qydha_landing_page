<template>
  <article
    dir="rtl"
    class="match-3d"
    :class="[
      `match-3d--${vm.state.toLowerCase()}`,
      { 'match-3d--requester': !!requesterMatchClass },
    ]"
    :aria-label="title"
  >
    <div class="match-3d__body">
      <header class="flex items-center gap-2">
        <h2
          class="min-w-0 flex-1 truncate text-start text-sm font-bold leading-relaxed"
          :title="title"
        >
          {{ title }}
        </h2>

        <span
          class="inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-0.5 text-xs font-bold leading-relaxed"
          :class="vm.statusBadgeClass"
          :title="vm.matchStatusText"
        >
          <IconSleepGame v-if="vm.statusIcon === 'sleep'" class="text-[12px]" />
          <IconRunningGame v-else-if="vm.statusIcon === 'running'" class="text-[12px]" />
          <IconEndedGame v-else class="text-[12px]" />
          {{ vm.statusBadgeText }}
        </span>

        <UTooltip v-if="vm.showInfoButton" text="فتح حالة المباراة">
          <button
            type="button"
            class="match-3d__icon-btn"
            aria-label="فتح حالة المباراة"
            @click.stop="openStatusModal"
          >
            <IconInfo class="text-[13px]" />
          </button>
        </UTooltip>

        <UDropdownMenu
          v-if="canUseAdminActions"
          :items="adminActionItems"
          :content="{ align: 'end' }"
        >
          <button
            type="button"
            class="match-3d__icon-btn"
            aria-label="إجراءات المباراة"
            title="إجراءات المباراة"
            @click.stop
          >
            <UIcon name="i-heroicons-ellipsis-vertical" class="size-4" />
          </button>
        </UDropdownMenu>
      </header>

      <div class="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-stretch gap-2">
        <div
          class="match-3d__team"
          :class="[firstTeamSurfaceClass, canOpenUsTeamPlayers ? 'match-3d__team--action' : '']"
          :role="canOpenUsTeamPlayers ? 'button' : undefined"
          :tabindex="canOpenUsTeamPlayers ? 0 : undefined"
          :title="canOpenUsTeamPlayers ? 'عرض لاعبي الفريق' : undefined"
          @click="onTeamClick($event, 'us')"
          @keydown.enter.prevent="openTeamPlayers('us')"
        >
          <UIcon name="i-mdi-cards-spade" class="size-4 shrink-0" />
          <span class="match-3d__team-name" :class="vm.firstTeamNameClasses" :title="usTeamPrimary">{{ usTeamPrimary }}</span>
          <span v-if="usTeamSecondary.trim()" class="match-3d__team-sub">{{ usTeamSecondary }}</span>
        </div>

        <div dir="ltr" class="match-3d__score">
          <template v-if="showScore">
            <div class="flex items-center gap-1 text-xl font-extrabold tabular-nums leading-none">
              <span>{{ themScore ?? 0 }}</span>
              <span class="text-sm opacity-50">:</span>
              <span>{{ usScore ?? 0 }}</span>
            </div>
            <div
              v-if="showMoshtaraScore"
              class="mt-1.5 flex items-center gap-1 border-t border-current/20 pt-1.5 text-xs font-bold tabular-nums leading-none"
            >
              <span>{{ themMoshtaraScore ?? 0 }}</span>
              <span class="opacity-50">:</span>
              <span>{{ usMoshtaraScore ?? 0 }}</span>
            </div>
          </template>
          <span v-else class="text-sm font-extrabold">VS</span>
        </div>

        <div
          class="match-3d__team"
          :class="[secondTeamSurfaceClass, canOpenThemTeamPlayers ? 'match-3d__team--action' : '']"
          :role="canOpenThemTeamPlayers ? 'button' : undefined"
          :tabindex="canOpenThemTeamPlayers ? 0 : undefined"
          :title="canOpenThemTeamPlayers ? 'عرض لاعبي الفريق' : undefined"
          @click="onTeamClick($event, 'them')"
          @keydown.enter.prevent="openTeamPlayers('them')"
        >
          <UIcon name="i-mdi-cards-club" class="size-4 shrink-0" />
          <span class="match-3d__team-name" :class="vm.secondTeamNameClasses" :title="themTeamPrimary">{{ themTeamPrimary }}</span>
          <span v-if="themTeamSecondary.trim()" class="match-3d__team-sub">{{ themTeamSecondary }}</span>
        </div>
      </div>

      <ol v-if="sakkaScores.length > 1" class="flex gap-1 overflow-hidden" aria-label="نتائج الصكات">
        <li
          v-for="(sakka, index) in sakkaScores"
          :key="sakka.id"
          class="match-3d__sakka"
          :title="`الصكة ${index + 1}`"
        >
          <span class="opacity-60">{{ index + 1 }}</span>
          <span dir="ltr" class="font-bold tabular-nums">{{ sakka.themSakkaScore }}:{{ sakka.usSakkaScore }}</span>
        </li>
      </ol>

      <dl class="grid grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] gap-x-3 gap-y-0.5 border-t border-slate-200 pt-1.5 dark:border-slate-700">
        <div class="match-3d__meta">
          <dt><IconTable class="text-[13px]" /><span>الطاولة</span></dt>
          <dd :title="tableText">{{ tableText }}</dd>
        </div>
        <div class="match-3d__meta">
          <dt><UIcon name="i-mdi-view-grid-outline" class="size-3.5" /><span>الجولة</span></dt>
          <dd :title="roundText">{{ roundText }}</dd>
        </div>
        <div class="match-3d__meta">
          <dt><UIcon name="i-heroicons-clock" class="size-3.5" /><span class="sr-only">الوقت</span></dt>
          <dd :title="timeText">{{ timeText }}</dd>
        </div>
        <div class="match-3d__meta">
          <dt><UIcon name="i-mdi-cards-playing-outline" class="size-3.5" /><span class="sr-only">عدد الصكات</span></dt>
          <dd :title="sakkaText">{{ sakkaText }}</dd>
        </div>
        <div v-if="showRefereeIcon" class="match-3d__meta col-span-2">
          <dt><IconRefree class="text-[13px]" /><span class="sr-only">الحكم</span></dt>
          <dd :title="match.referee?.username">الحكم: {{ match.referee?.username }}</dd>
        </div>
      </dl>
    </div>

    <AppConfirmModal
      v-model:open="resetConfirmOpen"
      title="تأكيد إعادة الضبط"
      description="سيتم إعادة ضبط المباراة إلى حالتها الأولية. تأكد من تنفيذ الخطوات التالية قبل المتابعة."
      v-bind="refereeWarning"
      confirm-label="نعم، إعادة الضبط"
      confirm-icon="i-heroicons-arrow-path"
      confirm-color="warning"
      :loading="isResetPending"
      @confirm="confirmReset"
    />
    <AppConfirmModal
      v-model:open="backConfirmOpen"
      title="تأكيد عودة المباراة"
      description="سيتم إرجاع المباراة إلى حالة سابقة. تأكد من تنفيذ الخطوات التالية قبل المتابعة."
      v-bind="refereeWarning"
      confirm-label="نعم، عودة المباراة"
      confirm-icon="i-heroicons-arrow-left"
      confirm-color="warning"
      :loading="isBackPending"
      @confirm="confirmBack"
    />
  </article>
</template>

<script lang="ts" setup>
import type { Match } from "@/features/tournament/models/group";
import { useMatchNodeShared } from "~/features/tournament/bracket/composables/useMatchNodeShared";
import { useMatchNodeActions } from "~/features/tournament/bracket/composables/useMatchNodeActions";

const props = defineProps<{ match: Match }>();

const match = computed(() => props.match);

const {
  vm,
  requesterMatchClass,
  hasStaffOrAdminPrivileges,
  usTeamPrimary,
  usTeamSecondary,
  themTeamPrimary,
  themTeamSecondary,
  firstTeamSurfaceClass,
  secondTeamSurfaceClass,
  showScore,
  showMoshtaraScore,
  usScore,
  themScore,
  usMoshtaraScore,
  themMoshtaraScore,
  tableText,
  roundText,
  timeText,
  sakkaText,
  sakkaScores,
} = useMatchNodeShared(match);

const {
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
} = useMatchNodeActions(match, vm, hasStaffOrAdminPrivileges);

const title = computed(() => {
  const name = String(match.value.name ?? "").trim();
  if (name) return /^\d+$/.test(name) ? `المباراة ${name}` : name;
  const round = String(match.value.roundName ?? "").trim();
  if (!round) return "المباراة";
  return /^\d+$/.test(round) ? `الجولة ${round}` : round;
});

function onTeamClick(event: MouseEvent, side: "us" | "them") {
  const canOpen = side === "us" ? canOpenUsTeamPlayers.value : canOpenThemTeamPlayers.value;
  if (!canOpen) return;
  event.stopPropagation();
  openTeamPlayers(side);
}
</script>

<style scoped>
.match-3d {
  --match-3d-tone: #f97316;
  position: relative;
  overflow: hidden;
  border: 1px solid #cbd5e1;
  border-top: 5px solid var(--match-3d-tone);
  border-radius: 12px;
  background: #ffffff;
  color: #0f172a;
  flex-shrink: 0;
}

:global(.dark .match-3d) {
  border-color: #334155;
  border-top-color: var(--match-3d-tone);
  background: #111827;
  color: #f1f5f9;
}

.match-3d--running { --match-3d-tone: #10b981; }
.match-3d--paused { --match-3d-tone: #8b5cf6; }
.match-3d--ended { --match-3d-tone: #78716c; }

.match-3d--requester {
  border-color: var(--ui-primary);
  border-top-color: var(--match-3d-tone);
  box-shadow: inset 0 0 0 2px var(--ui-primary);
}

:global(.dark .match-3d--requester) {
  border-color: var(--ui-primary);
  border-top-color: var(--match-3d-tone);
}

.match-3d__body {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 10px 12px;
}

.match-3d__icon-btn {
  display: inline-flex;
  width: 28px;
  height: 28px;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  border: 1px solid #cbd5e1;
  border-radius: 6px;
  background: #f8fafc;
  color: #334155;
  cursor: pointer;
}

:global(.dark .match-3d__icon-btn) {
  border-color: #475569;
  background: #1e293b;
  color: #e2e8f0;
}

.match-3d__team {
  display: flex;
  min-width: 0;
  min-height: 96px;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  overflow: hidden;
  border-radius: 8px;
  padding: 6px 8px;
  text-align: center;
}

.match-3d__team.match-team--default {
  background: #f1f5f9;
}

:global(.dark .match-3d__team.match-team--default) {
  background: #1e293b;
}

.match-3d__team--action {
  cursor: pointer;
}

.match-3d__team--action:hover {
  outline: 2px solid var(--ui-primary);
  outline-offset: -2px;
}

.match-3d__team-name,
.match-3d__team-sub {
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  line-height: 1.6;
}

.match-3d__team-name {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  white-space: normal;
  overflow-wrap: anywhere;
  font-size: 14px;
  font-weight: 700;
  line-height: 1.5;
}

.match-3d__team-sub {
  font-size: 12px;
  font-weight: 500;
}

.match-3d__score {
  display: flex;
  min-width: 64px;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  border-radius: 8px;
  background: #0f172a;
  padding: 6px 10px;
  color: #f8fafc;
}

:global(.dark .match-3d__score) {
  background: #e2e8f0;
  color: #0f172a;
}

.match-3d__sakka {
  display: flex;
  min-width: 0;
  flex: 1;
  align-items: center;
  justify-content: center;
  gap: 4px;
  border-radius: 4px;
  background: #f1f5f9;
  padding: 2px 4px;
  font-size: 11px;
  white-space: nowrap;
}

:global(.dark .match-3d__sakka) {
  background: #1e293b;
}

.match-3d__meta {
  display: flex;
  min-width: 0;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  font-weight: 600;
  line-height: 1.6;
}

.match-3d__meta dt {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  gap: 4px;
  font-weight: 500;
  color: #64748b;
}

:global(.dark .match-3d__meta dt) {
  color: #94a3b8;
}

.match-3d__meta dd {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
