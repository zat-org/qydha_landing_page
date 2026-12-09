<template>
  <div
    class="flex justify-center items-center"
    :class="sizes[size].wrapper"
  >
    <div class="flex flex-col items-center gap-3">
      <UIcon
        :name="APP_ICONS.loading"
        class="animate-spin text-primary"
        :class="sizes[size].icon"
      />
      <p v-if="text" class="text-gray-500 dark:text-gray-400" :class="sizes[size].text">
        {{ text }}
      </p>
    </div>
  </div>
</template>

<script lang="ts" setup>
withDefaults(
  defineProps<{
    text?: string;
    size?: "sm" | "md" | "lg";
  }>(),
  { text: `${APP_LABELS.loading}...`, size: "md" },
);

const sizes = {
  sm: { wrapper: "py-4", icon: "size-6", text: "text-sm" },
  md: { wrapper: "py-12", icon: "size-8", text: "" },
  lg: { wrapper: "py-16 h-full", icon: "size-12", text: "text-lg" },
};
</script>
