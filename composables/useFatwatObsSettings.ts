import {
  doc,
  getDoc,
  onSnapshot,
  setDoc,
  type Unsubscribe,
} from "firebase/firestore";
import {
  DEFAULT_FATWAT_OBS_DESIGN,
  normalizeFatwatObsDesign,
  type FatwatObsDesign,
} from "~/features/fatwat/types/obsDesign";
import {
  FATWAT_OBS_SETTINGS_DOC,
  FATWAT_SETTINGS_COLLECTION,
  firebaseErrorMessage,
  getFatwatFirestore,
} from "~/utils/firebase";

export function useFatwatObsSettings() {
  const design = ref<FatwatObsDesign>(
    normalizeFatwatObsDesign(DEFAULT_FATWAT_OBS_DESIGN),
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
      const db = getFatwatFirestore();
      const snap = await getDoc(
        doc(db, FATWAT_SETTINGS_COLLECTION, FATWAT_OBS_SETTINGS_DOC),
      );
      if (!dirty.value) {
        design.value = normalizeFatwatObsDesign(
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
      const payload = normalizeFatwatObsDesign(design.value);
      const db = getFatwatFirestore();
      await setDoc(
        doc(db, FATWAT_SETTINGS_COLLECTION, FATWAT_OBS_SETTINGS_DOC),
        { ...payload, updatedAt: Date.now() },
        { merge: true },
      );
      design.value = normalizeFatwatObsDesign(payload);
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
      const db = getFatwatFirestore();
      unsub = onSnapshot(
        doc(db, FATWAT_SETTINGS_COLLECTION, FATWAT_OBS_SETTINGS_DOC),
        (snap) => {
          if (dirty.value) return;
          design.value = normalizeFatwatObsDesign(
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
    startListening,
    resetToDefaults,
    takeSnapshot,
    discardChanges,
    markDirty,
    patch,
  };
}
