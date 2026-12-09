<template>
<TournamentPlayer/>
</template>

<script lang="ts" setup>
import TournamentPlayer from '~/features/tournament/players/components/TournamentPlayer.vue';
definePageMeta({
  middleware: ['auth', 'permission'],
  permissions: ["tournamentPlayers:manage"],
});
 useHead({
  title:' اللاعبين في البطولة',
  meta:[
    {name:'description',content:'اللاعبين في البطولة'},
    { property: 'og:title', content: 'قيدها |Qydha' },
    { property: 'og:image', content: '/images/preview.PNG'}
  ]
 })
</script>

<style>

</style>