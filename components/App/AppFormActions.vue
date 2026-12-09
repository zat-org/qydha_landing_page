<template>
  <div class="flex w-full items-center justify-between gap-2">
    <UButton
      :label="submitLabel"
      :icon="submitIcon"
      :color="submitColor"
      :loading="loading"
      :disabled="loading || disabled"
      @click="emit('submit')"
    />
    <UButton
      :label="cancelLabel"
      color="neutral"
      variant="soft"
      :disabled="loading"
      @click="emit('cancel')"
    />
  </div>
</template>

<script lang="ts" setup>
import type { ButtonProps } from "@nuxt/ui";

withDefaults(
  defineProps<{
    submitLabel?: string;
    submitIcon?: string;
    submitColor?: ButtonProps["color"];
    cancelLabel?: string;
    loading?: boolean;
    disabled?: boolean;
  }>(),
  {
    submitLabel: APP_LABELS.save,
    submitColor: "primary",
    cancelLabel: APP_LABELS.cancel,
  },
);

const emit = defineEmits<{ submit: []; cancel: [] }>();
</script>
