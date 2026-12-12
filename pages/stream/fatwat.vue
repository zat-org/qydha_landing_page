<template>
  <div class="mx-auto flex w-full max-w-6xl flex-col gap-6 p-4 sm:p-6">
    <AppPageHeader
      title="نشرة الفتوات"
      description="إدارة الأسماء والنقاط وتصميم شريط OBS"
      :count="items.length"
      back-to="/stream"
    >
      <template #actions>
        <UButton
          label="تصميم OBS"
          icon="i-heroicons-paint-brush"
          color="warning"
          variant="soft"
          @click="openDesignModal"
        />
        <UButton
          label="نسخ رابط OBS"
          icon="i-heroicons-clipboard-document"
          color="neutral"
          variant="soft"
          @click="copyObsLink"
        />
        <UButton
          label="فتح OBS"
          icon="i-heroicons-arrow-top-right-on-square"
          color="primary"
          variant="soft"
          :to="obsPath"
          target="_blank"
        />
      </template>
    </AppPageHeader>

    <FatwatManageList
      :items="items"
      :pending="pending"
      :error="error"
      :busy-id="busyId"
      :busy-action="busyAction"
      @add-click="openAdd"
      @edit-click="openEdit"
      @delta="onDelta"
      @remove="onRemove"
    />

    <FatwatObsDesignModal
      v-model:open="designOpen"
      v-model:design="obsDesign"
      :preview-items="previewItems"
      :dirty="obsDirty"
      :saving="obsSaving"
      :error="obsError"
      @dirty="obsMarkDirty"
      @save="onSaveDesign"
      @reset="onResetDesign"
      @request-close="onDesignCloseRequest"
    />

    <FatwatAddModal
      ref="addModalRef"
      v-model:open="addOpen"
      @submit="onAdd"
    />

    <FatwatEditModal
      ref="editModalRef"
      v-model:open="editOpen"
      :entry="editingEntry"
      @submit="onEditSubmit"
    />
  </div>
</template>

<script lang="ts" setup>
import FatwatAddModal from "~/features/fatwat/components/FatwatAddModal.vue";
import FatwatEditModal from "~/features/fatwat/components/FatwatEditModal.vue";
import FatwatManageList from "~/features/fatwat/components/FatwatManageList.vue";
import FatwatObsDesignModal from "~/features/fatwat/components/FatwatObsDesignModal.vue";
import type { FatwatEntry } from "~/composables/useFatwatEntries";

definePageMeta({
  middleware: ["auth", "permission"],
  permissions: ["fatwat:manage"],
});

useHead({
  title: "نشرة الفتوات",
});

const toast = useToast();
const { confirm } = useAppConfirm();

const addModalRef = ref<InstanceType<typeof FatwatAddModal> | null>(null);
const editModalRef = ref<InstanceType<typeof FatwatEditModal> | null>(null);
const addOpen = ref(false);
const editOpen = ref(false);
const designOpen = ref(false);
const editingEntry = ref<FatwatEntry | null>(null);

const {
  items,
  scoredItems,
  pending,
  error,
  pollingPaused,
  busyId,
  busyAction,
  addName,
  changeScore,
  updateEntry,
  remove,
  startPolling,
} = useFatwatEntries();

const {
  design: obsDesign,
  dirty: obsDirty,
  saving: obsSaving,
  error: obsError,
  refresh: refreshObsSettings,
  save: saveObsSettings,
  resetToDefaults,
  takeSnapshot,
  discardChanges,
  markDirty: obsMarkDirty,
} = useFatwatObsSettings();

const obsPath = "/obs/fatwat";

const SAMPLE_PREVIEW = [
  { id: "sample-1", name: "أحمد", score: 3 },
  { id: "sample-2", name: "سارة", score: 2 },
  { id: "sample-3", name: "خالد", score: 5 },
  { id: "sample-4", name: "نورة", score: 1 },
];

const previewItems = computed(() =>
  scoredItems.value.length ? scoredItems.value : SAMPLE_PREVIEW,
);

startPolling(4000);
void refreshObsSettings()
  .then(() => takeSnapshot())
  .catch(() => {});

watch([addOpen, editOpen, designOpen], ([a, e, d]) => {
  pollingPaused.value = a || e || d;
});

function openAdd() {
  addOpen.value = true;
}

function openEdit(item: FatwatEntry) {
  if (busyId.value) return;
  editingEntry.value = item;
  editOpen.value = true;
}

async function openDesignModal() {
  try {
    await refreshObsSettings();
  } catch {
    // keep current local design
  }
  takeSnapshot();
  designOpen.value = true;
}

async function onSaveDesign() {
  try {
    await saveObsSettings();
    takeSnapshot();
    toast.add({ title: "تم حفظ تصميم OBS", color: "success" });
  } catch {
    toast.add({ title: "تعذر حفظ التصميم", color: "error" });
  }
}

function onResetDesign() {
  resetToDefaults();
}

async function onDesignCloseRequest() {
  if (!obsDirty.value) {
    designOpen.value = false;
    return;
  }

  const leave = await confirm({
    title: "تغييرات غير محفوظة",
    message: "لديك تعديلات على تصميم OBS لم تُحفظ. هل تريد الإغلاق بدون حفظ؟",
    confirmLabel: "إغلاق بدون حفظ",
    confirmIcon: "i-heroicons-x-mark",
    confirmColor: "error",
    cancelLabel: "البقاء للتعديل",
  });

  if (!leave) return;
  discardChanges();
  designOpen.value = false;
}

async function onAdd(name: string) {
  try {
    await addName(name);
    toast.add({ title: "تمت الإضافة", color: "success" });
    addModalRef.value?.finish(true);
  } catch {
    toast.add({ title: "تعذر إضافة الاسم", color: "error" });
    addModalRef.value?.finish(false);
  }
}

async function onDelta(id: string, delta: number) {
  try {
    await changeScore(id, delta);
  } catch {
    toast.add({ title: "تعذر تحديث النقاط", color: "error" });
  }
}

async function onEditSubmit(
  id: string,
  patch: { name: string; score: number },
) {
  const confirmed = await confirm({
    title: "تأكيد التعديل",
    message: `هل تريد حفظ تعديل «${patch.name}» بنقاط ${patch.score}؟`,
    confirmLabel: "حفظ التعديل",
    confirmIcon: "i-heroicons-check",
    confirmColor: "primary",
  });

  if (!confirmed) {
    editModalRef.value?.finish(false);
    return;
  }

  try {
    await updateEntry(id, patch);
    toast.add({ title: "تم الحفظ", color: "success" });
    editModalRef.value?.finish(true);
    editingEntry.value = null;
  } catch {
    toast.add({ title: "تعذر حفظ التعديل", color: "error" });
    editModalRef.value?.finish(false);
  }
}

async function onRemove(item: FatwatEntry) {
  const confirmed = await confirm({
    title: "تأكيد الحذف",
    message: `هل تريد حذف «${item.name}»؟`,
    confirmLabel: "حذف",
    confirmIcon: "i-heroicons-trash",
    confirmColor: "error",
  });
  if (!confirmed) return;

  try {
    await remove(item.id);
    toast.add({ title: "تم الحذف", color: "success" });
  } catch {
    toast.add({ title: "تعذر الحذف", color: "error" });
  }
}

async function copyObsLink() {
  const url =
    typeof window !== "undefined"
      ? `${window.location.origin}${obsPath}`
      : obsPath;
  try {
    await navigator.clipboard.writeText(url);
    toast.add({ title: "تم نسخ رابط OBS", color: "success" });
  } catch {
    toast.add({
      title: url,
      description: "انسخ الرابط يدوياً",
      color: "neutral",
    });
  }
}
</script>
