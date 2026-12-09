<template>
  <div
    class="flex flex-col items-center justify-center text-center px-4"
    :class="compact ? 'py-6' : 'py-12'"
  >
    <UIcon
      :name="icon"
      class="mb-3 text-gray-400"
      :class="compact ? 'text-3xl' : 'text-5xl'"
    />
    <p class="text-gray-500 dark:text-gray-400" :class="{ 'mb-4': actionLabel || $slots.default }">
      {{ message }}
    </p>
    <p v-if="description" class="mb-4 text-sm text-gray-400 dark:text-gray-500">
      {{ description }}
    </p>
    <slot>
      <AppAddButton
        v-if="actionLabel"
        :label="actionLabel"
        :icon="actionIcon"
        @click="emit('action')"
      />
    </slot>
  </div>
</template>

<script lang="ts" setup>
withDefaults(
  defineProps<{
    message?: string;
    description?: string;
    icon?: string;
    actionLabel?: string;
    actionIcon?: string;
    compact?: boolean;
  }>(),
  {
    message: APP_LABELS.empty,
    icon: APP_ICONS.empty,
    actionIcon: APP_ICONS.add,
  },
);

const emit = defineEmits<{ action: [] }>();
</script>
