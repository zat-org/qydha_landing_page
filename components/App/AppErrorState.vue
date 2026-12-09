<template>
  <UAlert
    color="error"
    variant="soft"
    :icon="APP_ICONS.error"
    :title="title"
    :description="message"
    class="mb-4"
  >
    <template v-if="retryable" #actions>
      <UButton
        color="error"
        variant="soft"
        :label="APP_LABELS.retry"
        @click="emit('retry')"
      />
    </template>
  </UAlert>
</template>

<script lang="ts" setup>
const props = withDefaults(
  defineProps<{
    title?: string;
    description?: string;
    error?: unknown;
    retryable?: boolean;
  }>(),
  { title: APP_LABELS.loadError, retryable: true },
);

const emit = defineEmits<{ retry: [] }>();

const message = computed(() => {
  if (props.description) return props.description;
  const err = props.error as { message?: string } | null | undefined;
  return err?.message || APP_LABELS.loadError;
});
</script>
