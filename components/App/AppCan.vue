<template>
  <slot v-if="allowed" />
  <slot v-else name="fallback" />
</template>

<script lang="ts" setup>
const props = defineProps<{
  permission: Permission | Permission[];
  all?: boolean;
  tournamentId?: string;
}>();

const { can, canAll } = usePermissions();

const allowed = computed(() => {
  const options = { tournamentId: props.tournamentId };
  if (props.all && Array.isArray(props.permission)) {
    return canAll(props.permission, options);
  }
  return can(props.permission, options);
});
</script>
