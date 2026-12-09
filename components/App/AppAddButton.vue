<template>
  <UButton :icon="icon" :label="label" color="primary" />
</template>

<script lang="ts" setup>
withDefaults(
  defineProps<{
    label?: string;
    icon?: string;
  }>(),
  { label: APP_LABELS.add, icon: APP_ICONS.add },
);
</script>
