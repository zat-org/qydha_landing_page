<template>
<Assets />
</template>

<script lang="ts" setup>
definePageMeta({
    middleware: ['auth', 'permission'],
    permissions: ["assets:manage"],
})
useHead({
  title:'الملفات الثابته',
  meta:[
    {name:'description',content:'الملفات الثابته'},
    { property: 'og:title', content: 'قيدها |Qydha' },
    { property: 'og:image', content: '/images/preview.PNG'}
  ]
})

</script>

<style>

</style>