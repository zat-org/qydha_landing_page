import {
  DEFAULT_FATWAT_OBS_DESIGN,
  normalizeFatwatObsDesign,
  type FatwatObsDesign,
} from "~/features/fatwat/types/obsDesign";
import { useMyAuthStore } from "~/store/Auth";

type SettingsResponse = { design: FatwatObsDesign };

function authHeaders() {
  const authStore = useMyAuthStore();
  const token = authStore.user?.jwtToken;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export function useFatwatObsSettings() {
  const design = ref<FatwatObsDesign>(
    normalizeFatwatObsDesign(DEFAULT_FATWAT_OBS_DESIGN),
  );
  const pending = ref(false);
  const saving = ref(false);
  const error = ref<string | null>(null);
  const dirty = ref(false);

  async function refresh(options?: { silent?: boolean }) {
    const silent = options?.silent === true;
    if (!silent) {
      pending.value = true;
      error.value = null;
    }
    try {
      const data = await $fetch<SettingsResponse>("/api/fatwat/settings");
      if (!dirty.value) {
        design.value = normalizeFatwatObsDesign(data.design);
      }
    } catch (e: unknown) {
      const err = e as { statusMessage?: string; message?: string };
      error.value = err.statusMessage || err.message || "فشل تحميل إعدادات OBS";
      throw e;
    } finally {
      if (!silent) pending.value = false;
    }
  }

  async function save() {
    saving.value = true;
    error.value = null;
    try {
      const payload = normalizeFatwatObsDesign(design.value);
      const data = await $fetch<SettingsResponse>("/api/fatwat/settings", {
        method: "PUT",
        body: { design: payload },
        headers: authHeaders(),
      });
      design.value = normalizeFatwatObsDesign(data.design);
      dirty.value = false;
      return design.value;
    } catch (e: unknown) {
      const err = e as { statusMessage?: string; message?: string };
      error.value = err.statusMessage || err.message || "فشل حفظ إعدادات OBS";
      throw e;
    } finally {
      saving.value = false;
    }
  }

  const snapshot = ref<FatwatObsDesign>(
    normalizeFatwatObsDesign(DEFAULT_FATWAT_OBS_DESIGN),
  );

  function takeSnapshot() {
    snapshot.value = normalizeFatwatObsDesign(design.value);
    dirty.value = false;
  }

  function discardChanges() {
    design.value = normalizeFatwatObsDesign(snapshot.value);
    dirty.value = false;
  }

  function resetToDefaults() {
    design.value = normalizeFatwatObsDesign(DEFAULT_FATWAT_OBS_DESIGN);
    dirty.value = true;
  }

  function markDirty() {
    dirty.value = true;
  }

  function patch(partial: Partial<FatwatObsDesign>) {
    design.value = normalizeFatwatObsDesign({ ...design.value, ...partial });
    dirty.value = true;
  }

  // Keep snapshot aligned after successful load/save.
  watch(dirty, (isDirty) => {
    if (!isDirty) snapshot.value = normalizeFatwatObsDesign(design.value);
  });

  return {
    design,
    pending,
    saving,
    error,
    dirty,
    refresh,
    save,
    resetToDefaults,
    takeSnapshot,
    discardChanges,
    markDirty,
    patch,
  };
}
