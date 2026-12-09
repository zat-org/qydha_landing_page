<template>
  <UButton v-bind="$attrs">
    <template v-for="(_, name) in $slots" #[name]="slotData">
      <slot :name="name" v-bind="slotData || {}" />
    </template>
  </UButton>
</template>

<script lang="ts" setup>
defineOptions({ inheritAttrs: false });
</script>
