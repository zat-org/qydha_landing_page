<template>
  <UCard :ui="{ root: 'flex flex-col h-full', ...ui }">
    <template v-if="hasHeader" #header>
      <slot v-if="$slots.header" name="header" />
      <div v-else class="flex flex-wrap items-center justify-between gap-3">
        <div class="flex items-center gap-3 min-w-0">
          <UButton
            v-if="showBack"
            color="error"
            variant="soft"
            :icon="APP_ICONS.back"
            :label="backLabel"
            :to="backTo"
            @click="onBack"
          />
          <div v-if="title || description || $slots.title" class="min-w-0">
            <slot name="title">
              <h1 v-if="title" class="text-2xl font-bold truncate">{{ title }}</h1>
              <p v-if="description" class="text-sm text-gray-500 dark:text-gray-400">
                {{ description }}
              </p>
            </slot>
          </div>
        </div>
        <div v-if="$slots.actions" class="flex flex-wrap items-center gap-2">
          <slot name="actions" />
        </div>
      </div>
    </template>

    <div class="flex flex-col gap-6">
      <slot />
    </div>

    <template v-if="$slots.footer" #footer>
      <slot name="footer" />
    </template>
  </UCard>
</template>

<script lang="ts" setup>
const props = withDefaults(
  defineProps<{
    title?: string;
    description?: string;
    showBack?: boolean;
    backTo?: string;
    backLabel?: string;
    ui?: Record<string, string>;
  }>(),
  {
    showBack: true,
    backLabel: APP_LABELS.back,
  },
);

const slots = useSlots();
const router = useRouter();

const hasHeader = computed(
  () =>
    props.showBack ||
    !!props.title ||
    !!props.description ||
    !!slots.header ||
    !!slots.title ||
    !!slots.actions,
);

const onBack = () => {
  if (props.backTo) return;
  router.back();
};
</script>
