<template>
  <UInput
    v-model="local"
    :icon="APP_ICONS.search"
    :placeholder="placeholder"
    v-bind="$attrs"
  />
</template>

<script lang="ts" setup>
defineOptions({ inheritAttrs: false });

const model = defineModel<string>({ default: "" });

const props = withDefaults(
  defineProps<{
    placeholder?: string;
    debounce?: number;
  }>(),
  { placeholder: APP_LABELS.search, debounce: 0 },
);

const local = ref(model.value);
let timer: ReturnType<typeof setTimeout> | undefined;

watch(local, (value) => {
  if (!props.debounce) {
    model.value = value;
    return;
  }
  clearTimeout(timer);
  timer = setTimeout(() => (model.value = value), props.debounce);
});

watch(model, (value) => {
  if (value !== local.value) local.value = value;
});

onBeforeUnmount(() => clearTimeout(timer));
</script>
