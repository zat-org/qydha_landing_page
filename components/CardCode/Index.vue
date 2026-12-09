<template>
    <AppSearchInput
      class="grow"
      v-model="groupNameFilter"
      placeholder="البحث باسم المجموعة"
      size="sm"
    />

    <UTable
      :key="tableKey"
      :data="filteredItems"
      :loading="pending"
      :columns="cols"
    >
      <template #action-cell="{ row }">
        <AppRowActions
          size="sm"
          variant="soft"
          :show-edit="row.original.canUpdate"
          :show-delete="row.original.canDelete"
          @edit="handleUpdate(row.original)"
          @delete="handleDelete(row.original)"
        >
          <template #before>
            <UButton
              color="primary"
              :icon="APP_ICONS.add"
              variant="soft"
              @click="handleAdd(row.original)"
            />
          </template>
        </AppRowActions>
      </template>
    </UTable>

    <AppPagination
      v-model:page="currentPage"
      :total="data?.totalCount"
      :items-per-page="data?.pageSize"
      hide-on-single-page
    />
</template>

<script lang="ts" setup>
import type { CardGroupI } from "~/models/CardCode";
import UpdateModal from "./UpdateModal.vue";
import AddModal from "./AddModal.vue";

const groupNameFilter = ref("");
const showUsedOnly = ref(false);
const overlay = useOverlay();
const { getCardCodeGroups, deleteCardCodeGroup } = useCardCode();
const { data, pending, error, refresh, currentPage } =
  await getCardCodeGroups();

watch(groupNameFilter, () => {
  if (currentPage.value !== 1) {
    currentPage.value = 1;
  }
});

const cols = [
  { accessorKey: "groupCode", header: "اسم المجموعة" },
  { accessorKey: "totalCount", header: "العدد الكلي" },
  { accessorKey: "usedCount", header: "المستخدم" },
  { accessorKey: "notUsedCount", header: "المتبقي" },
  { accessorKey: "numberOfDays", header: "الايام" },
  { accessorKey: "action", header: APP_LABELS.actions },
];

const tableKey = ref(`table-${Date.now()}`)

const filteredItems = computed(() => {
  if (!data.value?.items) return [];
  const items = data.value.items;
  
  if (!groupNameFilter.value.trim()) {
    return items;
  }

  return items.filter((item) => {
    const searchTerm = groupNameFilter.value.toLowerCase().trim();
    const groupCode = item.groupCode.toLowerCase();
    return groupCode.includes(searchTerm);
  });
});

const handleAdd = (row: CardGroupI) => {
  let selectedGroup = filteredItems.value.find((g) => {
    return g.groupCode == row.groupCode;
  });
  if (selectedGroup) overlay.create(AddModal, { props: { cardGroup: selectedGroup } }).open();
};

const handleUpdate = (row: CardGroupI) => {
  let selectedGroup = filteredItems.value.find((g) => {
    return g.groupCode == row.groupCode;
  });
  if (selectedGroup) overlay.create(UpdateModal, {props:{ cardGroup: selectedGroup }}).open();
};

const deleteREQ = await deleteCardCodeGroup();
const { confirmDelete } = useConfirmDelete();
const handleDelete = (row: CardGroupI) =>
  confirmDelete({
    message: `هل أنت متأكد من حذف المجموعة "${row.groupCode}"؟`,
    action: async () => {
      await deleteREQ.fetchREQ(row.groupCode);
      return deleteREQ.status.value === "success";
    },
    errorDescription: () => toErrorMessage(deleteREQ.error.value),
  });

watch(() => data.value?.items, () => {
  tableKey.value = `table-${Date.now()}`
}, { deep: true })
</script>