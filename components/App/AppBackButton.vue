<template>
  <UButton
    :icon="APP_ICONS.back"
    :label="label"
    :to="to"
    variant="ghost"
    color="neutral"
  />
</template>

<script lang="ts" setup>
withDefaults(
  defineProps<{
    to?: string;
    label?: string;
  }>(),
  { label: APP_LABELS.back },
);
</script>
