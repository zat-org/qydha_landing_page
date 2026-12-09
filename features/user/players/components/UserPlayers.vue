<template>
  <AppListCard>
    <template #header>
      <AppPageHeader title="اللاعبين" :count="players.length" back-to="/stream">
        <template #actions>
          <AppAddButton label="إضافة لاعب" @click="openAddModal" />
        </template>
      </AppPageHeader>
    </template>

    <AppAsyncState
      :status="getREQ.status.value"
      :error="getREQ.error.value"
      loading-text="جاري تحميل اللاعبين..."
      error-title="خطأ في تحميل اللاعبين"
      @retry="getREQ.refresh()"
    >
      <div class="flex flex-col gap-4">
        <AppSearchInput
          v-model="query"
          placeholder="بحث باسم اللاعب"
          class="max-w-md"
        />
        <UTable :data="filteredPlayers" :columns="cols" hover class="flex-1">
          <template #empty>
            <AppEmptyState
              icon="i-heroicons-user-group"
              message="لا يوجد لاعبون"
              action-label="إضافة لاعب"
              @action="openAddModal"
            />
          </template>
          <template #name-cell="{ row }">
            <div class="flex items-center gap-3">
              <UAvatar
                :src="row.original.url || undefined"
                :alt="row.original.name"
                size="lg"
                icon="i-heroicons-user"
              />
              <p class="font-medium text-gray-900 dark:text-gray-100">
                {{ row.original.name }}
              </p>
            </div>
          </template>
          <template #actions-cell="{ row }">
            <AppRowActions
              variant="solid"
              edit-label="تعديل الاسم"
              :delete-label="APP_LABELS.delete"
              :disabled="!row.original.playerId"
              :deleting="
                deleteREQ.status.value === 'pending' &&
                deletingId === row.original.playerId
              "
              @edit="openUpdateNameModal(row.original)"
              @delete="onDeletePlayer(row.original)"
            >
              <template #middle>
                <UButton
                  color="neutral"
                  variant="soft"
                  icon="i-heroicons-photo"
                  label="الصورة"
                  :disabled="!row.original.playerId"
                  @click="openUpdateImageModal(row.original)"
                />
              </template>
            </AppRowActions>
          </template>
        </UTable>
      </div>
    </AppAsyncState>
  </AppListCard>
</template>

<script lang="ts" setup>
import type { UserPlayer } from "~/models/user";
import AddPlayerModal from "./AddPlayerModal.vue";
import UpdatePlayerNameModal from "./UpdatePlayerNameModal.vue";
import UpdatePlayerImageModal from "./UpdatePlayerImageModal.vue";
import { useUserPlayersApi } from "../composables/useUserPlayersApi";

const overlay = useOverlay();
const getREQ = useUserPlayersApi().getMe();
const deleteREQ = useUserPlayersApi().deletePlayer();
const query = ref("");
const deletingId = ref<string | null>(null);

const players = computed(() => getREQ.data.value?.players ?? []);

const filteredPlayers = computed(() => {
  const q = query.value.trim().toLowerCase();
  if (!q) return players.value;
  return players.value.filter((p) => p.name.toLowerCase().includes(q));
});

const existingNames = computed(() => players.value.map((p) => p.name));

const cols = [
  { accessorKey: "name", header: "اللاعب" },
  { accessorKey: "actions", header: APP_LABELS.actions },
];

function openAddModal() {
  overlay
    .create(AddPlayerModal, {
      props: { existingNames: existingNames.value },
    })
    .open();
}

function openUpdateNameModal(player: UserPlayer) {
  overlay.create(UpdatePlayerNameModal, { props: { player } }).open();
}

function openUpdateImageModal(player: UserPlayer) {
  overlay.create(UpdatePlayerImageModal, { props: { player } }).open();
}

const { confirmDelete } = useConfirmDelete();
function onDeletePlayer(player: UserPlayer) {
  const playerId = player.playerId;
  if (!playerId) return;

  return confirmDelete({
    message: `هل أنت متأكد من حذف اللاعب "${player.name}"؟`,
    action: async () => {
      deletingId.value = playerId;
      await deleteREQ.fetchREQ(playerId);
      deletingId.value = null;
      return deleteREQ.status.value === "success";
    },
    errorDescription: () => toErrorMessage(deleteREQ.error.value, "حدث خطأ أثناء حذف اللاعب"),
  });
}
</script>
