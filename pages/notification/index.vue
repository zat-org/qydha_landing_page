<template>
  <Notification/>
</template>

<script lang="ts" setup>
definePageMeta({
    middleware: ['auth', 'permission'],
    permissions: ["notifications:send"],
})
useHead({
  title:'الإشعارات',
  meta:[
    {name:'description',content:'الإشعارات'},
    { property: 'og:title', content: 'قيدها |Qydha' },
    { property: 'og:image', content: '/images/preview.PNG'}
  ]
})

</script>

<style>

</style>