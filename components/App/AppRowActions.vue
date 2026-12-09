<template>
  <UFieldGroup :size="size">
    <slot name="before" />
    <UButton
      v-if="showEdit"
      :icon="editIcon"
      :label="editLabel"
      :aria-label="editLabel || APP_LABELS.edit"
      color="warning"
      :variant="variant"
      :disabled="disabled"
      @click="emit('edit')"
    />
    <slot name="middle" />
    <UButton
      v-if="showDelete"
      :icon="APP_ICONS.delete"
      :label="deleteLabel"
      :aria-label="deleteLabel || APP_LABELS.delete"
      color="error"
      :variant="variant"
      :loading="deleting"
      :disabled="disabled"
      @click="emit('delete')"
    />
    <slot />
  </UFieldGroup>
</template>

<script lang="ts" setup>
import type { ButtonProps } from "@nuxt/ui";

withDefaults(
  defineProps<{
    showEdit?: boolean;
    showDelete?: boolean;
    editIcon?: string;
    editLabel?: string;
    deleteLabel?: string;
    size?: ButtonProps["size"];
    variant?: ButtonProps["variant"];
    deleting?: boolean;
    disabled?: boolean;
  }>(),
  {
    showEdit: true,
    showDelete: true,
    editIcon: APP_ICONS.edit,
    size: "md",
    variant: "outline",
  },
);

const emit = defineEmits<{ edit: []; delete: [] }>();
</script>
