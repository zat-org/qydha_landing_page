<template>
  <div class="mx-auto flex w-full max-w-6xl flex-col gap-6 p-4 sm:p-6">
    <AppPageHeader
      title="نشرة الفيتو"
      description="إدارة الأسماء والنقاط وتصميم شريط OBS"
      :count="items.length"
      back-to="/stream"
    >
      <template #actions>
        <UButton
          :label="
            pendingObsCount
              ? `تحديث OBS (${pendingObsCount})`
              : 'تحديث OBS'
          "
          icon="i-heroicons-cloud-arrow-up"
          color="error"
          :disabled="!pendingObsCount || savingObsData"
          :loading="savingObsData"
          @click="saveObsData"
        />
        <UButton
          label="تصميم OBS"
          icon="i-heroicons-paint-brush"
          color="error"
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

    <UAlert
      v-if="pendingObsCount"
      color="warning"
      variant="soft"
      title="تعديلات غير مرسلة إلى الشريط"
      :description="`لديك ${pendingObsCount} تغييرات محلية. اضغط «تحديث OBS» لإرسالها.`"
      class="max-w-2xl"
    />

    <VetoManageList
      :items="displayItems"
      :pending="pending"
      :error="error"
      :page-size="20"
      :busy-id="busyId"
      :busy-action="busyAction"
      :dirty-ids="dirtyIds"
      @add-click="openAdd"
      @edit-click="openEdit"
      @adjust-request="openScoreDelta"
      @visibility-change="onVisibilityChange"
      @remove="onRemove"
    />

    <VetoObsDesignModal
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

    <VetoAddModal
      ref="addModalRef"
      v-model:open="addOpen"
      @submit="onAdd"
    />

    <VetoEditModal
      ref="editModalRef"
      v-model:open="editOpen"
      :entry="editingEntry"
      @submit="onEditSubmit"
    />

    <VetoScoreDeltaModal
      ref="scoreDeltaModalRef"
      v-model:open="scoreDeltaOpen"
      :entry="scoreDeltaEntry"
      :direction="scoreDeltaDirection"
      @submit="onScoreDeltaSubmit"
    />
  </div>
</template>

<script lang="ts" setup>
import VetoAddModal from "~/features/veto/components/VetoAddModal.vue";
import VetoEditModal from "~/features/veto/components/VetoEditModal.vue";
import VetoManageList from "~/features/veto/components/VetoManageList.vue";
import VetoObsDesignModal from "~/features/veto/components/VetoObsDesignModal.vue";
import VetoScoreDeltaModal from "~/features/veto/components/VetoScoreDeltaModal.vue";
import type { VetoEntry } from "~/composables/useVetoEntries";

definePageMeta({
  middleware: ["auth", "permission"],
  permissions: ["veto:manage"],
});

useHead({
  title: "نشرة الفيتو",
});

const toast = useToast();
const { confirm } = useAppConfirm();

const addModalRef = ref<InstanceType<typeof VetoAddModal> | null>(null);
const editModalRef = ref<InstanceType<typeof VetoEditModal> | null>(null);
const scoreDeltaModalRef = ref<InstanceType<typeof VetoScoreDeltaModal> | null>(
  null,
);
const addOpen = ref(false);
const editOpen = ref(false);
const designOpen = ref(false);
const scoreDeltaOpen = ref(false);
const editingEntry = ref<VetoEntry | null>(null);
const scoreDeltaEntry = ref<VetoEntry | null>(null);
const scoreDeltaDirection = ref<1 | -1>(1);

const {
  items,
  scoredItems,
  pending,
  error,
  pollingPaused,
  busyId,
  busyAction,
  addName,
  commitPatches,
  remove,
  startPolling,
} = useVetoEntries();

type VetoDraft = {
  score?: number;
  visible?: boolean;
  name?: string;
};

const drafts = ref<Record<string, VetoDraft>>({});
const savingObsData = ref(false);

function liveVisible(row?: VetoEntry) {
  return row?.visible !== false;
}

const displayItems = computed(() =>
  items.value.map((row) => {
    const d = drafts.value[row.id];
    return d ? { ...row, ...d } : row;
  }),
);

const dirtyIds = computed(() => Object.keys(drafts.value));
const pendingObsCount = computed(() => dirtyIds.value.length);

function patchDraft(id: string, patch: VetoDraft) {
  const live = items.value.find((row) => row.id === id);
  const merged: VetoDraft = { ...(drafts.value[id] ?? {}), ...patch };
  const next: VetoDraft = {};

  if (typeof merged.score === "number" && Number.isFinite(merged.score)) {
    const score = Math.max(0, Math.floor(merged.score));
    if (!live || score !== live.score) next.score = score;
  }

  if (typeof merged.visible === "boolean") {
    if (!live || merged.visible !== liveVisible(live)) {
      next.visible = merged.visible;
    }
  }

  if (typeof merged.name === "string") {
    const name = merged.name.trim();
    if (name && (!live || name !== live.name)) next.name = name;
  }

  const copy = { ...drafts.value };
  if (Object.keys(next).length) copy[id] = next;
  else delete copy[id];
  drafts.value = copy;
}

watch(items, (list) => {
  const ids = new Set(list.map((row) => row.id));
  const copy = { ...drafts.value };
  let changed = false;
  for (const id of Object.keys(copy)) {
    if (!ids.has(id)) {
      delete copy[id];
      changed = true;
    }
  }
  if (changed) drafts.value = copy;
});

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
} = useVetoObsSettings();

const obsPath = "/obs/veto";

const SAMPLE_PREVIEW = [
  { id: "sample-1", name: "سام", score: 2 },
  { id: "sample-2", name: "جوانب", score: 2 },
  { id: "sample-3", name: "ابو علياء", score: 2 },
  { id: "sample-4", name: "أسود", score: 1 },
  { id: "sample-5", name: "المبيد", score: 1 },
];

const previewItems = computed(() =>
  scoredItems.value.length ? scoredItems.value : SAMPLE_PREVIEW,
);

startPolling();
void refreshObsSettings()
  .then(() => takeSnapshot())
  .catch(() => {});

watch([addOpen, editOpen, designOpen, scoreDeltaOpen], ([a, e, d, s]) => {
  pollingPaused.value = a || e || d || s;
});

function openAdd() {
  addOpen.value = true;
}

function openEdit(item: VetoEntry) {
  if (busyId.value || savingObsData.value) return;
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

function openScoreDelta(item: VetoEntry, direction: 1 | -1) {
  if (busyId.value || savingObsData.value) return;
  if (direction < 0 && item.score <= 0) return;
  scoreDeltaEntry.value = item;
  scoreDeltaDirection.value = direction;
  scoreDeltaOpen.value = true;
}

function onScoreDeltaSubmit(id: string, delta: number) {
  const row = displayItems.value.find((item) => item.id === id);
  if (!row) {
    scoreDeltaModalRef.value?.finish(false);
    return;
  }
  patchDraft(id, { score: Math.max(0, row.score + Math.trunc(delta)) });
  scoreDeltaOpen.value = false;
  scoreDeltaModalRef.value?.finish(true);
  scoreDeltaEntry.value = null;
}

function onVisibilityChange(item: VetoEntry, visible: boolean) {
  patchDraft(item.id, { visible });
}

async function onEditSubmit(
  id: string,
  patch: { name: string; score: number },
) {
  const confirmed = await confirm({
    title: "تأكيد التعديل",
    message: `هل تريد حفظ تعديل «${patch.name}» بنقاط ${patch.score}؟ سيُرسل إلى الشريط عند «تحديث OBS».`,
    confirmLabel: "حفظ التعديل",
    confirmIcon: "i-heroicons-check",
    confirmColor: "primary",
  });

  if (!confirmed) {
    editModalRef.value?.finish(false);
    return;
  }

  patchDraft(id, { name: patch.name, score: patch.score });
  toast.add({
    title: "حُفظ محلياً",
    description: "اضغط «تحديث OBS» لإرسال التعديل إلى الشريط",
    color: "success",
  });
  editModalRef.value?.finish(true);
  editingEntry.value = null;
}

async function saveObsData() {
  const patches = Object.entries(drafts.value).map(([id, draft]) => ({
    id,
    ...draft,
  }));
  if (!patches.length || savingObsData.value) return;

  savingObsData.value = true;
  try {
    await commitPatches(patches);
    drafts.value = {};
    toast.add({ title: "تم تحديث OBS", color: "success" });
  } catch {
    toast.add({ title: "تعذر تحديث OBS", color: "error" });
  } finally {
    savingObsData.value = false;
  }
}

async function onRemove(item: VetoEntry) {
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
