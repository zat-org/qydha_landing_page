<template>
  <TournamentGet v-if="showDetailShell" :id="id" />
  <NuxtPage v-else />
</template>

<script lang="ts" setup>
import TournamentGet from "~/features/tournament/detail/components/TournamentGet/index.vue";
import { shouldShowTournamentDetailShell } from "~/features/tournament/detail/utils/tournamentNavigation.utils";
import { useMyAuthStore } from "~/store/Auth";

const route = useRoute();
const authStore = useMyAuthStore();
onBeforeUnmount(() => authStore.clearTournamentAccess());
const id = computed(() => route.params.id?.toString() ?? "");

const showDetailShell = computed(() =>
  shouldShowTournamentDetailShell(route, id.value),
);

useHead({
  title: "البطولة",
  meta: [{ name: "description", content: "البطولة" }],
});
</script>
