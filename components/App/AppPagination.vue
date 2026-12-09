<template>
  <div v-if="visible" class="flex justify-center" :class="wrapperClass">
    <UPagination
      v-model:page="page"
      :total="total"
      :items-per-page="itemsPerPage"
      v-bind="$attrs"
    />
  </div>
</template>

<script lang="ts" setup>
defineOptions({ inheritAttrs: false });

const page = defineModel<number>("page", { default: 1 });

const props = withDefaults(
  defineProps<{
    total?: number | null;
    itemsPerPage?: number;
    hideOnSinglePage?: boolean;
    wrapperClass?: string;
  }>(),
  { total: 0, itemsPerPage: 10, hideOnSinglePage: false, wrapperClass: "mt-4" },
);

const visible = computed(() => {
  const total = props.total ?? 0;
  if (total <= 0) return false;
  return !props.hideOnSinglePage || total > props.itemsPerPage;
});
</script>
