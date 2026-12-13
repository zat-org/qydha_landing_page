import {
  doc,
  getDoc,
  onSnapshot,
  setDoc,
  type Unsubscribe,
} from "firebase/firestore";
import {
  DEFAULT_VETO_OBS_DESIGN,
  normalizeVetoObsDesign,
  type VetoObsDesign,
} from "~/features/veto/types/obsDesign";
import {
  VETO_OBS_SETTINGS_DOC,
  VETO_SETTINGS_COLLECTION,
  firebaseErrorMessage,
  getVetoFirestore,
} from "~/utils/firebase";

export function useVetoObsSettings() {
  const design = ref<VetoObsDesign>(
    normalizeVetoObsDesign(DEFAULT_VETO_OBS_DESIGN),
  );
  const pending = ref(false);
  const saving = ref(false);
  const error = ref<string | null>(null);
  const dirty = ref(false);

  async function refresh(options?: { silent?: boolean }) {
    if (!import.meta.client) return;
    const silent = options?.silent === true;
    if (!silent) {
      pending.value = true;
      error.value = null;
    }
    try {
      const db = getVetoFirestore();
      const snap = await getDoc(
        doc(db, VETO_SETTINGS_COLLECTION, VETO_OBS_SETTINGS_DOC),
      );
      if (!dirty.value) {
        design.value = normalizeVetoObsDesign(
          snap.exists() ? (snap.data() as Record<string, unknown>) : null,
        );
      }
    } catch (e: unknown) {
      error.value = firebaseErrorMessage(e) || "فشل تحميل إعدادات OBS";
      throw e;
    } finally {
      if (!silent) pending.value = false;
    }
  }

  async function save() {
    saving.value = true;
    error.value = null;
    try {
      const payload = normalizeVetoObsDesign(design.value);
      const db = getVetoFirestore();
      await setDoc(
        doc(db, VETO_SETTINGS_COLLECTION, VETO_OBS_SETTINGS_DOC),
        { ...payload, updatedAt: Date.now() },
        { merge: true },
      );
      design.value = normalizeVetoObsDesign(payload);
      dirty.value = false;
      return design.value;
    } catch (e: unknown) {
      error.value = firebaseErrorMessage(e) || "فشل حفظ إعدادات OBS";
      throw e;
    } finally {
      saving.value = false;
    }
  }

  /** Realtime Firestore listener for OBS design (replaces HTTP polling). */
  function startListening() {
    if (!import.meta.client) return;

    let unsub: Unsubscribe | undefined;
    try {
      const db = getVetoFirestore();
      unsub = onSnapshot(
        doc(db, VETO_SETTINGS_COLLECTION, VETO_OBS_SETTINGS_DOC),
        (snap) => {
          if (dirty.value) return;
          design.value = normalizeVetoObsDesign(
            snap.exists() ? (snap.data() as Record<string, unknown>) : null,
          );
          error.value = null;
        },
        (e) => {
          error.value = firebaseErrorMessage(e) || "فشل تحميل إعدادات OBS";
        },
      );
    } catch (e: unknown) {
      error.value = firebaseErrorMessage(e) || "فشل تحميل إعدادات OBS";
    }

    onScopeDispose(() => {
      unsub?.();
    });
  }

  const snapshot = ref<VetoObsDesign>(
    normalizeVetoObsDesign(DEFAULT_VETO_OBS_DESIGN),
  );

  function takeSnapshot() {
    snapshot.value = normalizeVetoObsDesign(design.value);
    dirty.value = false;
  }

  function discardChanges() {
    design.value = normalizeVetoObsDesign(snapshot.value);
    dirty.value = false;
  }

  function resetToDefaults() {
    design.value = normalizeVetoObsDesign(DEFAULT_VETO_OBS_DESIGN);
    dirty.value = true;
  }

  function markDirty() {
    dirty.value = true;
  }

  function patch(partial: Partial<VetoObsDesign>) {
    design.value = normalizeVetoObsDesign({ ...design.value, ...partial });
    dirty.value = true;
  }

  watch(dirty, (isDirty) => {
    if (!isDirty) snapshot.value = normalizeVetoObsDesign(design.value);
  });

  return {
    design,
    pending,
    saving,
    error,
    dirty,
    refresh,
    save,
    startListening,
    resetToDefaults,
    takeSnapshot,
    discardChanges,
    markDirty,
    patch,
  };
}
