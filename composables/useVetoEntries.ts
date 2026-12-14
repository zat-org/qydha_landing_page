import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  updateDoc,
  writeBatch,
  type Unsubscribe,
} from "firebase/firestore";
import {
  VETO_COLLECTION,
  firebaseErrorMessage,
  getVetoFirestore,
  mapVetoEntry,
  type VetoEntry,
} from "~/utils/firebase";

export type { VetoEntry };

export type VetoBusyAction = "score" | "delete" | "update" | "add" | null;

export function useVetoEntries() {
  const items = ref<VetoEntry[]>([]);
  const pending = ref(false);
  const error = ref<string | null>(null);
  const pollingPaused = ref(false);
  const busyId = ref<string | null>(null);
  const busyAction = ref<VetoBusyAction>(null);

  const isBusy = computed(
    () =>
      busyId.value !== null ||
      busyAction.value === "add" ||
      busyAction.value === "update",
  );

  const scoredItems = computed(() =>
    items.value.filter((item) => item.score >= 1 && item.visible !== false),
  );

  function applySnapshotDocs(
    docs: Array<{ id: string; data: () => Record<string, unknown> }>,
  ) {
    items.value = docs.map((d) => mapVetoEntry(d.id, d.data()));
  }

  async function refresh(options?: { silent?: boolean }) {
    if (!import.meta.client) return;
    const silent = options?.silent === true;
    if (!silent) {
      pending.value = true;
      error.value = null;
    }
    try {
      const db = getVetoFirestore();
      const snap = await getDocs(
        query(collection(db, VETO_COLLECTION), orderBy("createdAt", "asc")),
      );
      applySnapshotDocs(
        snap.docs.map((d) => ({
          id: d.id,
          data: () => d.data() as Record<string, unknown>,
        })),
      );
    } catch (e: unknown) {
      error.value = firebaseErrorMessage(e) || "فشل تحميل القائمة";
      throw e;
    } finally {
      if (!silent) pending.value = false;
    }
  }

  async function addName(name: string) {
    const trimmed = name.trim();
    if (!trimmed) return;
    busyAction.value = "add";
    try {
      const db = getVetoFirestore();
      const createdAt = Date.now();
      const payload = { name: trimmed, score: 0, createdAt, visible: true };
      const ref = await addDoc(collection(db, VETO_COLLECTION), payload);
      const item: VetoEntry = { id: ref.id, ...payload };
      if (!items.value.some((row) => row.id === item.id)) {
        items.value = [...items.value, item];
      }
      return item;
    } catch (e: unknown) {
      error.value = firebaseErrorMessage(e);
      throw e;
    } finally {
      busyAction.value = null;
    }
  }

  async function changeScore(id: string, delta: number) {
    if (busyId.value) return;
    busyId.value = id;
    busyAction.value = "score";
    try {
      const db = getVetoFirestore();
      const ref = doc(db, VETO_COLLECTION, id);
      const item = await runTransaction(db, async (tx) => {
        const snap = await tx.get(ref);
        if (!snap.exists()) throw new Error("Not found");
        const current = snap.data() as Record<string, unknown>;
        const nextScore = Math.max(
          0,
          Number(current.score ?? 0) + Math.trunc(delta),
        );
        tx.update(ref, { score: nextScore });
        return mapVetoEntry(id, { ...current, score: nextScore });
      });
      items.value = items.value.map((row) => (row.id === id ? item : row));
      return item;
    } catch (e: unknown) {
      error.value = firebaseErrorMessage(e);
      throw e;
    } finally {
      busyId.value = null;
      busyAction.value = null;
    }
  }

  async function updateEntry(
    id: string,
    patch: { name?: string; score?: number; visible?: boolean },
  ) {
    const body: { name?: string; score?: number; visible?: boolean } = {};
    if (typeof patch.name === "string") body.name = patch.name.trim();
    if (typeof patch.score === "number" && Number.isFinite(patch.score)) {
      body.score = Math.max(0, Math.floor(patch.score));
    }
    if (typeof patch.visible === "boolean") body.visible = patch.visible;
    if (!("name" in body) && !("score" in body) && !("visible" in body)) return;

    busyId.value = id;
    busyAction.value = "update";
    try {
      const db = getVetoFirestore();
      const ref = doc(db, VETO_COLLECTION, id);
      await updateDoc(ref, body);
      const current = items.value.find((row) => row.id === id);
      const item: VetoEntry = {
        id,
        name: body.name ?? current?.name ?? "",
        score: body.score ?? current?.score ?? 0,
        createdAt: current?.createdAt ?? 0,
        visible: body.visible ?? current?.visible ?? true,
      };
      items.value = items.value.map((row) => (row.id === id ? item : row));
      return item;
    } catch (e: unknown) {
      error.value = firebaseErrorMessage(e);
      throw e;
    } finally {
      busyId.value = null;
      busyAction.value = null;
    }
  }

  async function setVisible(id: string, visible: boolean) {
    return updateEntry(id, { visible });
  }

  /** Write queued dashboard edits to Firestore (OBS listens live). */
  async function commitPatches(
    patches: Array<{
      id: string;
      score?: number;
      visible?: boolean;
      name?: string;
    }>,
  ) {
    const list = patches.filter(
      (p) =>
        typeof p.score === "number" ||
        typeof p.visible === "boolean" ||
        typeof p.name === "string",
    );
    if (!list.length) return;

    busyAction.value = "update";
    try {
      const db = getVetoFirestore();
      const batch = writeBatch(db);
      const applied = new Map<string, Partial<VetoEntry>>();

      for (const p of list) {
        const body: { score?: number; visible?: boolean; name?: string } = {};
        if (typeof p.name === "string") body.name = p.name.trim();
        if (typeof p.score === "number" && Number.isFinite(p.score)) {
          body.score = Math.max(0, Math.floor(p.score));
        }
        if (typeof p.visible === "boolean") body.visible = p.visible;
        if (!Object.keys(body).length) continue;
        batch.update(doc(db, VETO_COLLECTION, p.id), body);
        applied.set(p.id, body);
      }

      await batch.commit();
      items.value = items.value.map((row) => {
        const body = applied.get(row.id);
        return body ? { ...row, ...body } : row;
      });
    } catch (e: unknown) {
      error.value = firebaseErrorMessage(e);
      throw e;
    } finally {
      busyAction.value = null;
    }
  }

  async function remove(id: string) {
    busyId.value = id;
    busyAction.value = "delete";
    try {
      const db = getVetoFirestore();
      await deleteDoc(doc(db, VETO_COLLECTION, id));
      items.value = items.value.filter((item) => item.id !== id);
    } catch (e: unknown) {
      error.value = firebaseErrorMessage(e);
      throw e;
    } finally {
      busyId.value = null;
      busyAction.value = null;
    }
  }

  /** Realtime Firestore listener (replaces HTTP polling). */
  function startPolling(_intervalMs = 3000) {
    if (!import.meta.client) return;

    pending.value = true;
    error.value = null;

    let unsub: Unsubscribe | undefined;
    try {
      const db = getVetoFirestore();
      unsub = onSnapshot(
        query(collection(db, VETO_COLLECTION), orderBy("createdAt", "asc")),
        (snap) => {
          // Skip while a local mutation is in flight to avoid score flicker.
          if (!isBusy.value) {
            applySnapshotDocs(
              snap.docs.map((d) => ({
                id: d.id,
                data: () => d.data() as Record<string, unknown>,
              })),
            );
          }
          pending.value = false;
          error.value = null;
        },
        (e) => {
          error.value = firebaseErrorMessage(e) || "فشل تحميل القائمة";
          pending.value = false;
        },
      );
    } catch (e: unknown) {
      error.value = firebaseErrorMessage(e) || "فشل تحميل القائمة";
      pending.value = false;
    }

    onScopeDispose(() => {
      unsub?.();
    });
  }

  return {
    items,
    scoredItems,
    pending,
    error,
    pollingPaused,
    busyId,
    busyAction,
    isBusy,
    refresh,
    addName,
    changeScore,
    updateEntry,
    setVisible,
    commitPatches,
    remove,
    startPolling,
  };
}
