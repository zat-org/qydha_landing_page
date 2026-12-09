<template>
  <Codes />
</template>

<script lang="ts" setup>
definePageMeta({
    middleware: ['auth', 'permission'],
    permissions: ["codes:manage"],
})
useHead({
  title:'اكواد التسويق',
  meta:[
    {name:'description',content:'اكواد التسويق'},
    { property: 'og:title', content: 'قيدها |Qydha' },
    { property: 'og:image', content: '/images/preview.PNG'}
  ]
})

</script>

<style>

</style>