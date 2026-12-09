<template>
  <UCard :ui="{ root: 'flex flex-col h-full', ...ui }">
    <template v-if="$slots.header" #header>
      <slot name="header" />
    </template>
    <slot />
    <template v-if="$slots.footer" #footer>
      <slot name="footer" />
    </template>
  </UCard>
</template>

<script lang="ts" setup>
defineProps<{
  ui?: Record<string, string>;
}>();
</script>
