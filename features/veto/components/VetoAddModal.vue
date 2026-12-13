<template>
  <AppFormModal
    v-model:open="open"
    title="إضافة اسم"
    description="الاسم الجديد يبدأ بنقاط 0"
    submit-label="إضافة"
    submit-icon="i-heroicons-plus"
    :loading="loading"
    :disabled="!name.trim()"
    @submit="onSubmit"
    @close="reset"
  >
    <template #body>
      <UFormField label="الاسم" required>
        <UInput
          ref="inputRef"
          v-model="name"
          placeholder="أدخل اسماً"
          size="lg"
          autocomplete="off"
          :disabled="loading"
          @keydown.enter.prevent="onSubmit"
        />
      </UFormField>
    </template>
  </AppFormModal>
</template>

<script lang="ts" setup>
const open = defineModel<boolean>("open", { default: false });

const emit = defineEmits<{
  submit: [name: string];
}>();

const name = ref("");
const loading = ref(false);
const inputRef = ref<{ $el?: HTMLElement } | null>(null);

function reset() {
  name.value = "";
  loading.value = false;
}

watch(open, async (isOpen) => {
  if (!isOpen) {
    reset();
    return;
  }
  await nextTick();
  const el = inputRef.value?.$el?.querySelector?.("input") as
    | HTMLInputElement
    | undefined;
  el?.focus();
});

function onSubmit() {
  const trimmed = name.value.trim();
  if (!trimmed || loading.value) return;
  loading.value = true;
  emit("submit", trimmed);
}

function finish(success: boolean) {
  loading.value = false;
  if (success) open.value = false;
}

defineExpose({ finish });
</script>
