<template>
  <UBadge
    :color="current.color"
    :variant="variant"
    :size="size"
    :icon="current.icon"
    :label="current.label"
  />
</template>

<script lang="ts" setup>
import type { BadgeProps } from "@nuxt/ui";
import type { AppStatusMeta } from "~/utils/ui";

const props = withDefaults(
  defineProps<{
    status: string | number | boolean | null | undefined;
    map: Record<string, AppStatusMeta>;
    fallback?: AppStatusMeta;
    size?: BadgeProps["size"];
    variant?: BadgeProps["variant"];
  }>(),
  { size: "md", variant: "soft", fallback: undefined },
);

const current = computed<AppStatusMeta>(
  () =>
    props.map[String(props.status)] ??
    props.fallback ?? { label: String(props.status ?? "-"), color: "neutral" },
);
</script>
