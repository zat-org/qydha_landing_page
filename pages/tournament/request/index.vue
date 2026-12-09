<template>
<TournamentRequest/>
    
</template>
<script setup lang="ts">
import TournamentRequest from '~/features/tournament/request/components/TournamentRequest.vue';
definePageMeta({
  middleware: ['auth', 'permission'],
  permissions: ["tournamentRequests:read"],
});
 useHead({
  title:'طلبات البطولة',
  meta:[
    {name:'description',content:'طلبات  بطولة'},
    { property: 'og:title', content: 'قيدها |Qydha' },
    { property: 'og:image', content: '/images/preview.PNG'}
  ]
 })
</script>