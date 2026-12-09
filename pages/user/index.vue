<template>
    <keep-alive>
        <User />
    </keep-alive>
 
</template>

<script lang="ts" setup>
definePageMeta({
    middleware: ['auth', 'permission'],
    permissions: ["users:read"],
})

useHead({
  title:'المستخدمين',
  meta:[
    {name:'description',content:'المستخدمين'},
    { property: 'og:title', content: 'قيدها |Qydha' },
    { property: 'og:image', content: '/images/preview.PNG'}
  ]
})
</script>

<style>

</style>