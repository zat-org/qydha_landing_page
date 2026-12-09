<template>
  <UModal
    v-model:open="open"
    :title="title"
    :description="description"
  >
    <template #body>
      <div class="space-y-4">
        <slot>
          <p
            v-if="message"
            class="text-center text-lg leading-relaxed text-gray-700 dark:text-gray-200"
          >
            {{ message }}
          </p>
        </slot>
        <UAlert
          v-if="warningTitle || warningDescription"
          color="warning"
          variant="subtle"
          :icon="warningIcon"
          :title="warningTitle"
          :description="warningDescription"
        />
      </div>
    </template>
    <template #footer>
      <AppFormActions
        :submit-label="confirmLabel"
        :submit-icon="confirmIcon"
        :submit-color="confirmColor"
        :cancel-label="cancelLabel"
        :loading="loading"
        @submit="confirm"
        @cancel="cancel"
      />
    </template>
  </UModal>
</template>

<script lang="ts" setup>
import type { ButtonProps } from "@nuxt/ui";

const open = defineModel<boolean>("open", { default: undefined });

const props = withDefaults(
  defineProps<{
    title?: string;
    description?: string;
    message?: string;
    warningTitle?: string;
    warningDescription?: string;
    warningIcon?: string;
    confirmLabel?: string;
    confirmIcon?: string;
    confirmColor?: ButtonProps["color"];
    cancelLabel?: string;
    loading?: boolean;
  }>(),
  {
    title: APP_LABELS.confirmTitle,
    warningIcon: "i-mdi-alert-decagram-outline",
    confirmLabel: APP_LABELS.confirm,
    confirmIcon: "i-mdi-check",
    confirmColor: "primary",
    cancelLabel: APP_LABELS.cancel,
  },
);

const emit = defineEmits<{ confirm: []; close: [value: boolean] }>();

function confirm() {
  if (props.loading) return;
  emit("confirm");
  emit("close", true);
}

function cancel() {
  emit("close", false);
  open.value = false;
}

function handleKeydown(e: KeyboardEvent) {
  if (e.key === "Enter" && open.value) confirm();
}

onMounted(() => window.addEventListener("keydown", handleKeydown));
onBeforeUnmount(() => window.removeEventListener("keydown", handleKeydown));
</script>
