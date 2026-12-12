import { useMyAuthStore } from "~/store/Auth";

export type FatwatEntry = {
  id: string;
  name: string;
  score: number;
  createdAt: number;
};

export type FatwatBusyAction = "score" | "delete" | "update" | "add" | null;

type ListResponse = { items: FatwatEntry[] };
type ItemResponse = { item: FatwatEntry };

function authHeaders() {
  const authStore = useMyAuthStore();
  const token = authStore.user?.jwtToken;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export function useFatwatEntries() {
  const items = ref<FatwatEntry[]>([]);
  const pending = ref(false);
  const error = ref<string | null>(null);
  const pollingPaused = ref(false);
  const busyId = ref<string | null>(null);
  const busyAction = ref<FatwatBusyAction>(null);

  const isBusy = computed(() => busyId.value !== null || busyAction.value === "add");

  const scoredItems = computed(() =>
    items.value.filter((item) => item.score >= 1),
  );

  async function refresh(options?: { silent?: boolean }) {
    const silent = options?.silent === true;
    if (!silent) {
      pending.value = true;
      error.value = null;
    }
    try {
      const data = await $fetch<ListResponse>("/api/fatwat");
      items.value = data.items ?? [];
    } catch (e: unknown) {
      const err = e as {
        statusMessage?: string;
        data?: { statusMessage?: string };
        message?: string;
      };
      error.value =
        err?.data?.statusMessage ||
        err?.statusMessage ||
        err?.message ||
        "فشل تحميل القائمة";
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
      const data = await $fetch<ItemResponse>("/api/fatwat", {
        method: "POST",
        body: { name: trimmed },
        headers: authHeaders(),
      });
      items.value = [...items.value, data.item];
      return data.item;
    } finally {
      busyAction.value = null;
    }
  }

  async function changeScore(id: string, delta: number) {
    if (busyId.value) return;
    busyId.value = id;
    busyAction.value = "score";
    try {
      const data = await $fetch<ItemResponse>(`/api/fatwat/${id}`, {
        method: "PATCH",
        body: { delta },
        headers: authHeaders(),
      });
      items.value = items.value.map((item) =>
        item.id === id ? data.item : item,
      );
      return data.item;
    } finally {
      busyId.value = null;
      busyAction.value = null;
    }
  }

  async function updateEntry(
    id: string,
    patch: { name?: string; score?: number },
  ) {
    const body: { name?: string; score?: number } = {};
    if (typeof patch.name === "string") body.name = patch.name.trim();
    if (typeof patch.score === "number" && Number.isFinite(patch.score)) {
      body.score = Math.max(0, Math.floor(patch.score));
    }
    if (!("name" in body) && !("score" in body)) return;

    busyId.value = id;
    busyAction.value = "update";
    try {
      const data = await $fetch<ItemResponse>(`/api/fatwat/${id}`, {
        method: "PATCH",
        body,
        headers: authHeaders(),
      });
      items.value = items.value.map((item) =>
        item.id === id ? data.item : item,
      );
      return data.item;
    } finally {
      busyId.value = null;
      busyAction.value = null;
    }
  }

  async function remove(id: string) {
    busyId.value = id;
    busyAction.value = "delete";
    try {
      await $fetch(`/api/fatwat/${id}`, {
        method: "DELETE",
        headers: authHeaders(),
      });
      items.value = items.value.filter((item) => item.id !== id);
    } finally {
      busyId.value = null;
      busyAction.value = null;
    }
  }

  function startPolling(intervalMs = 3000) {
    if (!import.meta.client) return;

    void refresh().catch(() => {});
    const timer = setInterval(() => {
      if (pollingPaused.value || isBusy.value) return;
      void refresh({ silent: true }).catch(() => {});
    }, intervalMs);
    onScopeDispose(() => {
      clearInterval(timer);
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
    remove,
    startPolling,
  };
}
