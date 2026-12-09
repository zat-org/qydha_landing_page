<template>
  <div class="flex flex-col gap-4">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div class="flex items-center gap-4 min-w-0">
        <AppBackButton v-if="backTo" :to="backTo" />
        <slot name="title">
          <div class="min-w-0">
            <h1 class="text-2xl font-bold">
              <span>{{ title }}</span>
              <span v-if="count !== undefined && count !== null"> ({{ count }})</span>
            </h1>
            <p v-if="description" class="text-sm text-gray-500 dark:text-gray-400">
              {{ description }}
            </p>
          </div>
        </slot>
      </div>
      <div v-if="$slots.actions" class="flex flex-wrap items-center gap-2">
        <slot name="actions" />
      </div>
    </div>
    <div v-if="$slots.filters" class="flex flex-wrap items-end gap-3">
      <slot name="filters" />
    </div>
  </div>
</template>

<script lang="ts" setup>
defineProps<{
  title?: string;
  description?: string;
  count?: number | null;
  backTo?: string;
}>();
</script>
