<template>
  <UModal
    v-model:open="open"
    :title="title"
    :description="description"
    v-bind="$attrs"
  >
    <template v-if="$slots.default" #default>
      <slot />
    </template>
    <template #body>
      <slot name="body" />
    </template>
    <template v-if="!hideFooter" #footer>
      <slot name="footer">
        <AppFormActions
          :submit-label="submitLabel"
          :submit-icon="submitIcon"
          :submit-color="submitColor"
          :cancel-label="cancelLabel"
          :loading="loading"
          :disabled="disabled"
          @submit="emit('submit')"
          @cancel="cancel"
        />
      </slot>
    </template>
  </UModal>
</template>

<script lang="ts" setup>
import type { ButtonProps } from "@nuxt/ui";

defineOptions({ inheritAttrs: false });

const open = defineModel<boolean>("open", { default: undefined });

withDefaults(
  defineProps<{
    title?: string;
    description?: string;
    submitLabel?: string;
    submitIcon?: string;
    submitColor?: ButtonProps["color"];
    cancelLabel?: string;
    loading?: boolean;
    disabled?: boolean;
    hideFooter?: boolean;
  }>(),
  {
    submitLabel: APP_LABELS.save,
    submitColor: "primary",
    cancelLabel: APP_LABELS.cancel,
  },
);

const emit = defineEmits<{ submit: []; close: [] }>();

function cancel() {
  emit("close");
  open.value = false;
}
</script>
