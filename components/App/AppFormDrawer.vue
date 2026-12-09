<template>
  <UDrawer
    v-model:open="open"
    :direction="direction"
    :handle="false"
    :ui="{ ...drawerUi, ...ui }"
    v-bind="$attrs"
  >
    <template v-if="$slots.default" #default>
      <slot />
    </template>
    <template #header>
      <slot name="header">
        <div class="space-y-1 p-2 text-start">
          <h2 class="text-lg font-bold text-gray-900 dark:text-white">{{ title }}</h2>
          <p v-if="description || $slots.description" class="text-sm text-gray-500 dark:text-gray-400">
            <slot name="description">{{ description }}</slot>
          </p>
        </div>
      </slot>
    </template>
    <template #body>
      <slot name="body" />
    </template>
    <template v-if="!hideFooter" #footer>
      <slot name="footer">
        <div class="px-4 py-3">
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
        </div>
      </slot>
    </template>
  </UDrawer>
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
    direction?: "left" | "right" | "top" | "bottom";
    ui?: Record<string, string>;
  }>(),
  {
    submitLabel: APP_LABELS.save,
    submitIcon: "i-mdi-content-save-outline",
    submitColor: "primary",
    cancelLabel: APP_LABELS.cancel,
    direction: "left",
  },
);

const emit = defineEmits<{ submit: []; close: [] }>();

const drawerUi = {
  content:
    "max-w-[min(100vw-1rem,100rem)] w-full border-gray-200/90 dark:border-gray-800 sm:max-w-2xl",
  body: "flex flex-col min-h-0 overflow-y-auto p-0",
  header:
    "border-b border-gray-200/90 bg-gray-50/50 dark:border-gray-800 dark:bg-gray-950/40",
  footer:
    "border-t border-gray-200/90 bg-gray-50/95 dark:border-gray-800 dark:bg-gray-950/50",
};

function cancel() {
  emit("close");
  open.value = false;
}
</script>
