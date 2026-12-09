<template>
  <slot v-if="isLoading" name="loading">
    <AppLoadingState :text="loadingText" />
  </slot>
  <slot v-else-if="error" name="error" :error="error">
    <AppErrorState :title="errorTitle" :error="error" @retry="emit('retry')" />
  </slot>
  <slot v-else-if="empty" name="empty">
    <AppEmptyState
      :message="emptyMessage"
      :icon="emptyIcon"
      :action-label="emptyActionLabel"
      @action="emit('emptyAction')"
    />
  </slot>
  <slot v-else />
</template>

<script lang="ts" setup>
const props = defineProps<{
  loading?: boolean;
  /** Request status (`idle` | `pending` | `success` | `error`); `idle` and `pending` count as loading. */
  status?: string;
  error?: unknown;
  empty?: boolean;
  loadingText?: string;
  errorTitle?: string;
  emptyMessage?: string;
  emptyIcon?: string;
  emptyActionLabel?: string;
}>();

const emit = defineEmits<{ retry: []; emptyAction: [] }>();

const isLoading = computed(
  () => props.loading || props.status === "pending" || props.status === "idle",
);
</script>
