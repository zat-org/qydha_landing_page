<template>
  <AppFormModal
    :title="modalTitle"
    description="لاعبو الفريق"
    :ui="{ content: 'max-w-lg', body: 'overflow-y-auto max-h-[70vh]' }"
    hide-footer
  >
    <template #body>
      <AppAsyncState
        :loading="pending"
        :error="errorMessage ? { message: errorMessage } : null"
        :empty="!players.length"
        loading-text="جاري تحميل بيانات الفريق…"
        error-title="تعذّر تحميل الفريق"
        empty-message="لا يوجد لاعبون في هذا الفريق"
        empty-icon="i-heroicons-user-group"
        @retry="loadTeam"
      >
        <div class="flex flex-col gap-3 py-1">
          <PlayerContactCard
            v-for="player in players"
            :key="player.id"
            :player="player"
          />
        </div>
      </AppAsyncState>
    </template>
  </AppFormModal>
</template>

<script lang="ts" setup>
import type { ITeam } from "~/features/tournament/models/tournamentTeam";
import { useTourrnamentTeam } from "~/features/tournament/teams/composables/tourrnamentTeam";
import PlayerContactCard from "~/features/tournament/teams/components/PlayerContactCard.vue";

const props = defineProps<{
  tournamentId: string;
  teamId: string;
  teamName?: string | null;
}>();

const emit = defineEmits<{ close: [] }>();

const getTourTeam = useTourrnamentTeam().getTourTeam();

const pending = ref(true);
const errorMessage = ref<string | null>(null);
const team = ref<ITeam | null>(null);

const players = computed(() => team.value?.players ?? []);

const modalTitle = computed(
  () => team.value?.name || props.teamName?.split("|")[0]?.trim() || "لاعبو الفريق",
);

async function loadTeam() {
  pending.value = true;
  errorMessage.value = null;
  try {
    const result = await getTourTeam.fetchREQ(
      props.tournamentId,
      props.teamId,
    );
    if (!result) {
      errorMessage.value = "لم يتم العثور على الفريق";
      team.value = null;
      return;
    }
    team.value = result;
  } catch (e: unknown) {
    const err = e as { data?: { detail?: string }; message?: string };
    errorMessage.value =
      err?.data?.detail || err?.message || "حدث خطأ أثناء تحميل بيانات الفريق";
    team.value = null;
  } finally {
    pending.value = false;
  }
}

await loadTeam();
</script>
