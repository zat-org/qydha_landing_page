<template>
  <UFormField v-if="label" :label="label" :name="name" :class="fieldClass">
    <USelect
      v-model="model"
      :items="items"
      :multiple="multiple"
      :placeholder="placeholder"
      value-key="value"
      label-key="label"
      v-bind="$attrs"
    />
  </UFormField>
  <USelect
    v-else
    v-model="model"
    :items="items"
    :multiple="multiple"
    :placeholder="placeholder"
    value-key="value"
    label-key="label"
    v-bind="$attrs"
  />
</template>

<script lang="ts" setup>
defineOptions({ inheritAttrs: false });

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const model = defineModel<any>();

defineProps<{
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  items: any[];
  label?: string;
  name?: string;
  placeholder?: string;
  multiple?: boolean;
  fieldClass?: string;
}>();
</script>
