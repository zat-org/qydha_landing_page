<template>
  <AppListCard>
    <template #header>
      <AppPageHeader title="الحسابات البرمجية" :count="items">
        <template #actions>
          <AppAddButton label="إضافة حساب" @click="onAdd" />
        </template>
      </AppPageHeader>
    </template>

    <UTable :data="serviceAccounts" :columns="cols">
      <template #empty>
        <AppEmptyState message="لا توجد حسابات برمجية" />
      </template>
      <template #actions-cell="{ row }">
        <AppRowActions
          variant="solid"
          @edit="updateAccout(row.original)"
          @delete="delteAccount(row.original)"
        >
          <template #before>
            <UButton
              :icon="APP_ICONS.info"
              color="success"
              @click="openInfo(row.original)"
            />
          </template>
        </AppRowActions>
      </template>
    </UTable>
    <AppPagination v-model:page="page" :total="items" wrapper-class="mt-auto pt-4" />
  </AppListCard>
</template>

<script lang="ts" setup>
import type { IServiceAccount } from '~/models/serviceAccount';
import InfoModal from './InfoModal.vue';
import AddModal from './AddModal.vue';
import UpdateModal from './updateModal.vue';

const overlay = useOverlay()

const page = ref(1)
const items = ref(0)

const serviceAccountGetREQ = await useServiceAccount().getServiceAccounts()
await serviceAccountGetREQ.fetchREQ()
const serviceAccounts = computed(() => serviceAccountGetREQ.data.value?.accounts.items ?? [])

if (serviceAccountGetREQ.data.value) {
  page.value = serviceAccountGetREQ.data.value.accounts.currentPage
  items.value = serviceAccountGetREQ.data.value.accounts.totalCount
}
watch(page, async (newValue) => {
  await serviceAccountGetREQ.fetchREQ(newValue)
})
const cols = [
  { header: 'الاسم', accessorKey: 'name' },
  { header: 'الوصف', accessorKey: 'description' },
  { header: APP_LABELS.actions, accessorKey: 'actions' },
]

const openInfo = (row: IServiceAccount) => {
  overlay.create(InfoModal, {
    props: {
      serviceAccount: row
    }
  }).open()
}
const deletREQ = await useServiceAccount().deleteServiceAccount()
const { confirmDelete } = useConfirmDelete()
const delteAccount = (row: IServiceAccount) =>
  confirmDelete({
    message: `هل أنت متأكد من حذف الحساب "${row.name}"؟`,
    action: async () => {
      await deletREQ.fetchREQ(row.id)
      return deletREQ.status.value === 'success'
    },
    errorDescription: () => toErrorMessage(deletREQ.error.value),
  })
const onAdd = () => {
  overlay.create(AddModal).open()
}

const updateAccout = (row: IServiceAccount) => {
  overlay.create(UpdateModal, {
    props: {
      serviceAccount: row
    }
  }).open()
}
</script>
