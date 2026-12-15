<template>
  <div class="mx-auto flex w-full max-w-6xl flex-col gap-6 p-4 sm:p-6">
    <AppPageHeader
      title="نشرة الفيتو"
      description="إدارة الأسماء والنقاط وتصميم شريط OBS"
      :count="items.length"
      back-to="/stream"
    >
      <template #actions>
        <span
          v-if="pendingObsCount"
          class="inline-flex items-center gap-1 rounded-md bg-amber-500/15 px-2 py-1 text-xs font-medium text-amber-700 dark:text-amber-300"
        >
          <span class="size-1.5 shrink-0 rounded-full bg-amber-500" />
          {{ pendingObsCount }} غير محفوظة
        </span>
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
        <UDropdownMenu
          :items="settingsMenuItems"
          :popper="{ placement: 'bottom-end' }"
        >
          <UButton
            label="إعدادات OBS"
            icon="i-heroicons-cog-6-tooth"
            color="neutral"
            variant="soft"
            trailing-icon="i-heroicons-chevron-down"
          />
        </UDropdownMenu>
      </template>
    </AppPageHeader>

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
      @adjust-request="onScoreAdjust"
      @visibility-change="onVisibilityChange"
      @show-all="setAllVisible(true)"
      @hide-all="setAllVisible(false)"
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

    <VetoActionLogModal
      v-model:open="logOpen"
      :entries="actionLog"
      :pending="logPending"
    />
  </div>
</template>

<script lang="ts" setup>
import type { DropdownMenuItem } from "@nuxt/ui";
import VetoAddModal from "~/features/veto/components/VetoAddModal.vue";
import VetoEditModal from "~/features/veto/components/VetoEditModal.vue";
import VetoManageList from "~/features/veto/components/VetoManageList.vue";
import VetoObsDesignModal from "~/features/veto/components/VetoObsDesignModal.vue";
import VetoActionLogModal from "~/features/veto/components/VetoActionLogModal.vue";
import type { VetoEntry } from "~/composables/useVetoEntries";
import type { VetoObsDesign } from "~/features/veto/types/obsDesign";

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
const addOpen = ref(false);
const editOpen = ref(false);
const designOpen = ref(false);
const logOpen = ref(false);
const editingEntry = ref<VetoEntry | null>(null);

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
const savingPrefs = ref(false);

function liveVisible(row?: VetoEntry) {
  return row?.visible !== false;
}

function compareLiveOrder(a: VetoEntry, b: VetoEntry) {
  const aHidden = a.visible === false ? 1 : 0;
  const bHidden = b.visible === false ? 1 : 0;
  if (aHidden !== bHidden) return aHidden - bHidden;
  const ds = Number(b.score) - Number(a.score);
  if (ds !== 0) return ds;
  return String(a.name).localeCompare(String(b.name), "ar");
}

/** Draft values, ordered by live Firestore fields until تحديث OBS. */
const displayItems = computed(() => {
  const overlaid = items.value.map((row) => {
    const d = drafts.value[row.id];
    return d ? { ...row, ...d } : row;
  });

  const liveById = new Map(items.value.map((row) => [row.id, row]));
  return overlaid.sort((a, b) => {
    const la = liveById.get(a.id) ?? a;
    const lb = liveById.get(b.id) ?? b;
    return compareLiveOrder(la, lb);
  });
});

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

function setAllVisible(visible: boolean) {
  if (savingObsData.value) return;
  for (const row of items.value) {
    patchDraft(row.id, { visible });
  }
  appendActionLog({
    type: "visible-all",
    name: "",
    message: visible ? "أُظهر الجميع في الشريط" : "أُخفي الجميع من الشريط",
    to: visible ? "ظاهر" : "مخفي",
  });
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
  patch: patchObsDesign,
} = useVetoObsSettings();

const {
  entries: actionLog,
  pending: logPending,
  append: appendActionLog,
  refresh: refreshActionLog,
} = useVetoActionLog();

const obsPath = "/obs/veto";

const SAMPLE_PREVIEW = [
  { id: "sample-1", name: "سام", score: 2, visible: true },
  { id: "sample-2", name: "جوانب", score: 2, visible: true },
  { id: "sample-3", name: "ابو علياء", score: 2, visible: true },
  { id: "sample-4", name: "أسود", score: 1, visible: true },
  { id: "sample-5", name: "المبيد", score: 1, visible: true },
];

const previewItems = computed(() =>
  scoredItems.value.length ? scoredItems.value : SAMPLE_PREVIEW,
);

async function persistDesignPrefs(partial: Partial<VetoObsDesign>) {
  if (savingPrefs.value) return;
  savingPrefs.value = true;
  try {
    patchObsDesign(partial);
    await saveObsSettings();
    takeSnapshot();
    toast.add({ title: "تم حفظ الإعداد", color: "success" });
  } catch {
    toast.add({ title: "تعذر حفظ الإعداد", color: "error" });
  } finally {
    savingPrefs.value = false;
  }
}

const settingsMenuItems = computed<DropdownMenuItem[][]>(() => [
  [
    {
      label: "تصميم OBS",
      icon: "i-heroicons-paint-brush",
      onSelect: () => {
        void openDesignModal();
      },
    },
    {
      label: "نسخ رابط OBS",
      icon: "i-heroicons-clipboard-document",
      onSelect: () => {
        void copyObsLink();
      },
    },
    {
      label: "سجل التغييرات",
      icon: "i-heroicons-clock",
      onSelect: () => {
        logOpen.value = true;
        void refreshActionLog();
      },
    },
  ],
  [
    {
      label: obsDesign.value.showZeroScores
        ? "إخفاء النقاط 0 من شريط OBS"
        : "إظهار النقاط 0 في شريط OBS",
      icon: obsDesign.value.showZeroScores
        ? "i-heroicons-eye-slash"
        : "i-heroicons-eye",
      onSelect: () => {
        void persistDesignPrefs({
          showZeroScores: !obsDesign.value.showZeroScores,
        });
      },
    },
  ],
  [
    {
      label: "صوت لكل تغيير",
      icon:
        obsDesign.value.soundMode === "each"
          ? "i-heroicons-check"
          : "i-heroicons-speaker-wave",
      onSelect: () => {
        if (obsDesign.value.soundMode === "each") return;
        void persistDesignPrefs({ soundMode: "each" });
      },
    },
    {
      label: "صوت واحد لكل عملية زيادة/إنقاص",
      icon:
        obsDesign.value.soundMode === "batch"
          ? "i-heroicons-check"
          : "i-heroicons-speaker-x-mark",
      onSelect: () => {
        if (obsDesign.value.soundMode === "batch") return;
        void persistDesignPrefs({ soundMode: "batch" });
      },
    },
  ],
]);

startPolling();
void refreshObsSettings()
  .then(() => takeSnapshot())
  .catch(() => {});

watch([addOpen, editOpen, designOpen, logOpen], ([a, e, d, l]) => {
  pollingPaused.value = a || e || d || l;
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
    appendActionLog({
      type: "add",
      name,
      message: `أُضيف «${name}» بنقاط 0`,
      to: "0",
    });
    toast.add({ title: "تمت الإضافة", color: "success" });
    addModalRef.value?.finish(true);
  } catch {
    toast.add({ title: "تعذر إضافة الاسم", color: "error" });
    addModalRef.value?.finish(false);
  }
}

function onScoreAdjust(item: VetoEntry, direction: 1 | -1) {
  if (busyId.value || savingObsData.value) return;
  if (direction < 0 && item.score <= 0) return;
  const next = Math.max(0, item.score + direction);
  patchDraft(item.id, { score: next });
  appendActionLog({
    type: "score",
    name: item.name,
    message: `«${item.name}»: النقاط من ${item.score} إلى ${next}`,
    from: String(item.score),
    to: String(next),
  });
}

function onVisibilityChange(item: VetoEntry, visible: boolean) {
  patchDraft(item.id, { visible });
  appendActionLog({
    type: "visible",
    name: item.name,
    message: visible
      ? `أُظهر «${item.name}» في الشريط`
      : `أُخفي «${item.name}» من الشريط`,
    from: visible ? "مخفي" : "ظاهر",
    to: visible ? "ظاهر" : "مخفي",
  });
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

  const live = items.value.find((row) => row.id === id);
  const shown = displayItems.value.find((row) => row.id === id);
  const prevName = shown?.name ?? live?.name ?? "";
  const prevScore = shown?.score ?? live?.score ?? 0;
  patchDraft(id, { name: patch.name, score: patch.score });
  const bits: string[] = [];
  if (prevName !== patch.name) {
    bits.push(`الاسم من «${prevName}» إلى «${patch.name}»`);
  }
  if (prevScore !== patch.score) {
    bits.push(`النقاط من ${prevScore} إلى ${patch.score}`);
  }
  appendActionLog({
    type: "edit",
    name: patch.name,
    message: bits.length
      ? `تعديل «${patch.name}»: ${bits.join(" — ")}`
      : `تعديل «${patch.name}»`,
    from: `${prevName} / ${prevScore}`,
    to: `${patch.name} / ${patch.score}`,
  });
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
    appendActionLog({
      type: "obs-save",
      name: "",
      message: `أُرسل إلى OBS (${patches.length} تغيير)`,
      to: String(patches.length),
    });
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
    appendActionLog({
      type: "delete",
      name: item.name,
      message: `حُذف «${item.name}»`,
    });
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

function onSaveShortcut(e: KeyboardEvent) {
  if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== "s") return;
  e.preventDefault();
  if (e.repeat) return;

  if (designOpen.value) {
    if (obsDirty.value && !obsSaving.value) void onSaveDesign();
    return;
  }

  if (pendingObsCount.value && !savingObsData.value) void saveObsData();
}

onMounted(() => {
  window.addEventListener("keydown", onSaveShortcut);
});

onBeforeUnmount(() => {
  window.removeEventListener("keydown", onSaveShortcut);
});
</script>
