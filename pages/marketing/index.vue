<template>
  <Marketing/>
</template>

<script lang="ts" setup>
definePageMeta({
    middleware: ['auth', 'permission'],
    permissions: ["marketing:manage"],
})
useHead({
  title:'التسويق',
  meta:[
    {name:'description',content:'التسويق'},
    { property: 'og:title', content: 'قيدها |Qydha' },
    { property: 'og:image', content: '/images/preview.PNG'}
  ]
})

</script>

<style>

</style>