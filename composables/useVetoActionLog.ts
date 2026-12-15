import {
  collection,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  setDoc,
} from "firebase/firestore";
import {
  VETO_LOG_COLLECTION,
  getVetoFirestore,
} from "~/utils/firebase";
import type {
  VetoActionLog,
  VetoLogType,
} from "~/features/veto/types/actionLog";

const STORAGE_KEY = "qydha:veto-action-log";
const MAX_LOGS = 300;
const DUP_WINDOW_MS = 800;

const entries = ref<VetoActionLog[]>([]);
const pending = ref(false);
let hydrated = false;

function newId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function mapLog(id: string, data: Record<string, unknown>): VetoActionLog {
  const storedId = String(data.clientId ?? data.id ?? id);
  return {
    id: storedId || id,
    at: Number(data.at ?? 0),
    type: String(data.type ?? "edit") as VetoLogType,
    name: String(data.name ?? ""),
    message: String(data.message ?? ""),
    from: data.from != null ? String(data.from) : undefined,
    to: data.to != null ? String(data.to) : undefined,
  };
}

function fingerprint(row: Pick<VetoActionLog, "type" | "name" | "message" | "at">) {
  return `${row.type}|${row.name}|${row.message}|${Math.round(row.at / DUP_WINDOW_MS)}`;
}

function dedupe(rows: VetoActionLog[]) {
  const seen = new Set<string>();
  const out: VetoActionLog[] = [];
  const sorted = [...rows].sort((a, b) => b.at - a.at);
  for (const row of sorted) {
    const key = fingerprint(row);
    if (seen.has(key) || seen.has(row.id)) continue;
    seen.add(key);
    seen.add(row.id);
    out.push(row);
  }
  return out.slice(0, MAX_LOGS);
}

function readLocal(): VetoActionLog[] {
  if (!import.meta.client) return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return dedupe(
      parsed
        .map((row) =>
          mapLog(
            String((row as VetoActionLog).id ?? newId()),
            row as Record<string, unknown>,
          ),
        )
        .filter((row) => row.at > 0),
    );
  } catch {
    return [];
  }
}

function writeLocal(rows: VetoActionLog[]) {
  if (!import.meta.client) return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(rows.slice(0, MAX_LOGS)));
  } catch {
    /* quota */
  }
}

function persist(next: VetoActionLog[]) {
  entries.value = dedupe(next);
  writeLocal(entries.value);
}

function hydrate() {
  if (hydrated) return;
  hydrated = true;
  entries.value = readLocal();
}

export function useVetoActionLog() {
  hydrate();

  function append(partial: Omit<VetoActionLog, "id" | "at"> & { at?: number }) {
    const at = partial.at ?? Date.now();
    const latest = entries.value[0];
    if (
      latest &&
      latest.type === partial.type &&
      latest.name === partial.name &&
      latest.message === partial.message &&
      at - latest.at < DUP_WINDOW_MS
    ) {
      return latest;
    }

    const row: VetoActionLog = {
      id: newId(),
      at,
      type: partial.type,
      name: partial.name,
      message: partial.message,
      from: partial.from,
      to: partial.to,
    };
    persist([row, ...entries.value]);

    if (!import.meta.client) return row;
    void (async () => {
      try {
        const db = getVetoFirestore();
        await setDoc(doc(db, VETO_LOG_COLLECTION, row.id), {
          clientId: row.id,
          at: row.at,
          type: row.type,
          name: row.name,
          message: row.message,
          from: row.from ?? null,
          to: row.to ?? null,
        });
      } catch {
        /* local log still kept */
      }
    })();

    return row;
  }

  async function refresh() {
    if (!import.meta.client) return;
    pending.value = true;
    try {
      const db = getVetoFirestore();
      const snap = await getDocs(
        query(
          collection(db, VETO_LOG_COLLECTION),
          orderBy("at", "desc"),
          limit(MAX_LOGS),
        ),
      );
      const remote = snap.docs.map((d) =>
        mapLog(d.id, d.data() as Record<string, unknown>),
      );
      persist([...readLocal(), ...remote]);
    } catch {
      persist(readLocal());
    } finally {
      pending.value = false;
    }
  }

  return { entries, pending, append, refresh };
}
