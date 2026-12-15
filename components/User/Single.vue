<template>
  <AppDetailPage
    :title="pageTitle"
    :back-to="backTo"
  >
    <!-- Loading -->
    <div v-if="isLoading" class="flex flex-col gap-6">
      <div class="flex flex-col sm:flex-row gap-6 items-center sm:items-start">
        <USkeleton class="size-28 shrink-0 rounded-full" />
        <div class="flex-1 w-full space-y-3">
          <USkeleton class="h-8 w-48 mx-auto sm:mx-0" />
          <USkeleton class="h-5 w-64 mx-auto sm:mx-0" />
          <USkeleton class="h-5 w-56 mx-auto sm:mx-0" />
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            <USkeleton class="h-16" />
            <USkeleton class="h-16" />
          </div>
        </div>
      </div>
    </div>

    <UAlert
      v-else-if="isError"
      color="error"
      variant="soft"
      title="حدث خطأ"
      description="تعذر تحميل بيانات المستخدم. حاول لاحقا."
    />

    <template v-else>
      <!-- Identity -->
      <section class="flex flex-col sm:flex-row gap-6 items-center sm:items-start">
        <div class="relative size-28 sm:size-32 shrink-0 overflow-hidden rounded-full ring-2 ring-primary/30 bg-primary/5">
          <img
            v-if="userData?.user.avatarUrl"
            class="size-full object-cover"
            :src="userData.user.avatarUrl"
            :alt="userData.user.username"
          >
          <UIcon
            v-else
            name="i-heroicons-user-circle"
            class="size-full text-primary"
          />
        </div>

        <div class="flex-1 min-w-0 w-full text-center sm:text-start space-y-4">
          <div class="space-y-2">
            <h2 class="text-2xl font-bold text-highlighted truncate">
              {{ userData?.user.username }}
            </h2>
            <div class="flex flex-wrap justify-center sm:justify-start gap-2">
              <UBadge
                v-for="role in displayRoles"
                :key="role"
                :color="roleColor(role)"
                variant="subtle"
              >
                {{ userApi.getUserRoleLabel(role) || role }}
              </UBadge>
              <span
                v-if="!displayRoles.length"
                class="text-sm text-muted"
              >
                لا توجد أدوار
              </span>
            </div>
          </div>

          <div v-if="canEditRoles" class="max-w-md mx-auto sm:mx-0">
            <p class="text-xs text-muted mb-1.5">تعديل الأدوار</p>
            <USelect
              v-model="editableRoles"
              multiple
              :items="rolesOption"
              value-key="value"
              label-key="label"
              class="w-full"
              :disabled="rolesUpdating"
            />
          </div>
        </div>
      </section>

      <!-- Contact & meta -->
      <section class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div
          v-for="fact in userFacts"
          :key="fact.key"
          class="flex items-start gap-3 rounded-lg border border-default bg-elevated/40 px-3 py-3"
        >
          <UIcon :name="fact.icon" class="size-5 mt-0.5 shrink-0 text-primary" />
          <div class="min-w-0 flex-1">
            <p class="text-xs text-muted mb-0.5">{{ fact.label }}</p>
            <p
              class="text-sm font-medium text-highlighted break-all"
              :dir="fact.ltr ? 'ltr' : undefined"
            >
              {{ fact.value }}
            </p>
          </div>
          <UTooltip v-if="fact.copyable" :text="`نسخ ${fact.label}`">
            <UButton
              color="neutral"
              variant="ghost"
              size="xs"
              icon="i-heroicons-clipboard"
              @click="copyToClipboard(fact.raw || '')"
            />
          </UTooltip>
        </div>
      </section>

      <!-- Activity tables -->
      <section>
        <UTabs v-model="activeTab" :items="tabsItems" dir="rtl" class="w-full">
          <template #promo>
            <div class="pt-4 overflow-x-auto">
              <template v-if="promoCount > 0">
                <UTable
                  ref="poromoTable"
                  v-model:pagination="promoPagination"
                  :pagination-options="{ getPaginationRowModel: getPaginationRowModel() }"
                  :data="userData?.promoCodes"
                  :columns="promocols"
                  hover
                />
                <div class="flex justify-center pt-3">
                  <UPagination
                    :default-page="(promoTable?.tableApi?.getState().pagination.pageIndex || 0) + 1"
                    :items-per-page="promoTable?.tableApi?.getState().pagination.pageSize"
                    :total="promoTable?.tableApi?.getFilteredRowModel().rows.length"
                    @update:page="(p) => promoTable?.tableApi?.setPageIndex(p - 1)"
                  />
                </div>
              </template>
              <AppEmptyState v-else message="لا توجد أكواد" />
            </div>
          </template>

          <template #purchase>
            <div class="pt-4 overflow-x-auto">
              <template v-if="purchaseCount > 0">
                <UTable
                  ref="purchaseTable"
                  v-model:pagination="purchasePagination"
                  :pagination-options="{ getPaginationRowModel: getPaginationRowModel() }"
                  :data="userData?.purchases"
                  :columns="purchaseCols"
                  hover
                />
                <div class="flex justify-center pt-3">
                  <UPagination
                    :default-page="(purchaseTable?.tableApi?.getState().pagination.pageIndex || 0) + 1"
                    :items-per-page="purchaseTable?.tableApi?.getState().pagination.pageSize"
                    :total="purchaseTable?.tableApi?.getFilteredRowModel().rows.length"
                    @update:page="(p) => purchaseTable?.tableApi?.setPageIndex(p - 1)"
                  />
                </div>
              </template>
              <AppEmptyState v-else message="لا توجد مشتريات" />
            </div>
          </template>

          <template #influncer>
            <div class="pt-4 overflow-x-auto">
              <template v-if="influncerCount > 0">
                <UTable
                  ref="influncersTable"
                  v-model:pagination="influncerPagination"
                  :data="userData?.influencerCodes"
                  :columns="influncerCols"
                  hover
                >
                  <template #category-cell="{ row }">
                    <p>{{ row.original.categoryName }}</p>
                  </template>
                </UTable>
                <div class="flex justify-center pt-3">
                  <UPagination
                    :default-page="(influncersTable?.tableApi?.getState().pagination.pageIndex || 0) + 1"
                    :items-per-page="influncersTable?.tableApi?.getState().pagination.pageSize"
                    :total="influncersTable?.tableApi?.getFilteredRowModel().rows.length"
                    @update:page="(p) => influncersTable?.tableApi?.setPageIndex(p - 1)"
                  />
                </div>
              </template>
              <AppEmptyState v-else message="لا توجد أكواد للمؤثرين" />
            </div>
          </template>
        </UTabs>
      </section>
    </template>

    <template #actions>
      <UButton
        v-if="showOrganizerButton"
        color="primary"
        variant="outline"
        icon="i-heroicons-building-office"
        :to="`/user/${userData?.user.id}/organizer`"
      >
        ملف المنظم
      </UButton>
    </template>
  </AppDetailPage>
</template>

<script lang="ts" setup>
import { useMyAuthStore } from '~/store/Auth'
import { getPaginationRowModel } from '@tanstack/vue-table'
import type { AppColor } from '~/utils/ui'

const props = defineProps<{ id: string }>()
const userApi = useUsers()

const getREQ = await userApi.getSingleUser()
const updateREQ = await userApi.updateUser()
const toast = useToast()
const userStore = useMyAuthStore()
const { can } = usePermissions()
const route = useRoute()
const isMePage = computed(() => route.path === '/me')
const pageTitle = computed(() =>
  isMePage.value ? 'الصفحة الشخصية' : 'ملف المستخدم',
)
const backTo = computed(() => (isMePage.value ? undefined : '/user'))

if (isMePage.value) {
  await getREQ.fetchREQ('me')
} else {
  await getREQ.fetchREQ(props.id)
}

if (getREQ.status.value == 'error') {
  navigateTo('/user')
}

const userData = computed(() => getREQ.data.value)

const isLoading = computed(() => getREQ.status.value === 'pending' || getREQ.status.value === 'idle')
const isError = computed(() => getREQ.status.value === 'error')

const promoCount = computed(() => userData.value?.promoCodes?.length || 0)
const purchaseCount = computed(() => userData.value?.purchases?.length || 0)
const influncerCount = computed(() => userData.value?.influencerCodes?.length || 0)

const formattedCreatedOn = computed(() => formatDateTime(userData.value?.user.createdOn))
const formattedLastLogin = computed(() => formatDateTime(userData.value?.user.lastLogin))
const formattedExpireDate = computed(() => formatDateTime(userData.value?.user.expireDate))

const displayRoles = computed(() => userData.value?.user.roles ?? [])

const userFacts = computed(() => {
  const user = userData.value?.user
  if (!user) return []

  return [
    {
      key: 'phone',
      label: 'الجوال',
      icon: 'i-heroicons-phone',
      value: user.phone || '—',
      raw: user.phone,
      copyable: !!user.phone,
      ltr: true,
    },
    {
      key: 'email',
      label: 'البريد',
      icon: 'i-heroicons-envelope',
      value: user.email || 'لا يوجد بريد',
      raw: user.email || '',
      copyable: !!user.email,
      ltr: !!user.email,
    },
    {
      key: 'id',
      label: 'المعرّف',
      icon: 'i-heroicons-finger-print',
      value: user.id,
      raw: user.id,
      copyable: true,
      ltr: true,
    },
    {
      key: 'created',
      label: 'تاريخ الإنشاء',
      icon: 'i-heroicons-calendar',
      value: formattedCreatedOn.value,
      copyable: false,
      ltr: false,
    },
    {
      key: 'login',
      label: 'آخر تسجيل دخول',
      icon: 'i-heroicons-clock',
      value: formattedLastLogin.value,
      copyable: false,
      ltr: false,
    },
    {
      key: 'expire',
      label: 'انتهاء الاشتراك',
      icon: 'i-heroicons-calendar-days',
      value: formattedExpireDate.value,
      copyable: false,
      ltr: false,
    },
  ]
})

const activeTab = ref('promo')

const showOrganizerButton = computed(() => {
  if (can(PERMISSIONS.users.read)) return true
  if (userStore.user?.user.id === props.id) return true
  return false
})

const rolesUpdating = computed(() => updateREQ.status.value === 'pending')
const canEditRoles = computed(() => can(PERMISSIONS.users.assignRoles))

const actorRoles = computed(() => userStore.roles ?? [])
const isSuperAdminActor = computed(() => actorRoles.value.includes('SuperAdmin'))

const rolesOption = computed(() => {
  if (isSuperAdminActor.value) {
    return [
      { label: 'استريمر', value: 'Streamer' },
      { label: 'منظم بطوله', value: 'Organizer' },
      { label: 'استاف', value: 'StaffAdmin' },
    ]
  }

  return [
    { label: 'استريمر', value: 'Streamer' },
    { label: 'منظم بطوله', value: 'Organizer' },
  ]
})

const assignableRoleValues = computed(() => rolesOption.value.map((option) => option.value))

const editableRoles = ref<string[]>(
  (userData.value?.user.roles ?? []).filter((role) =>
    assignableRoleValues.value.includes(role),
  ),
)

const roleColor = (role: string): AppColor => {
  switch (role) {
    case 'SuperAdmin':
      return 'primary'
    case 'StaffAdmin':
      return 'success'
    case 'Streamer':
      return 'warning'
    case 'Organizer':
      return 'info'
    default:
      return 'neutral'
  }
}

watch(editableRoles, async (newAssignableRoles) => {
  const userId = userData.value?.user.id
  if (!userId) return

  const currentRoles = userData.value?.user.roles ?? []
  const preservedRoles = currentRoles.filter(
    (role) => !assignableRoleValues.value.includes(role),
  )
  const nextRoles = [...preservedRoles, ...newAssignableRoles]

  await updateREQ.fetchREQ(userId, nextRoles)
  if (updateREQ.status.value == 'success') {
    toast.add({
      title: 'تم تحديث الصلاحيات بنجاح',
      color: 'success',
    })
    await getREQ.fetchREQ(isMePage.value ? 'me' : props.id)
  }
})

const tabsItems = computed(() => [
  { slot: 'promo', label: `الأكواد (${promoCount.value})`, value: 'promo' },
  { slot: 'purchase', label: `المشتريات (${purchaseCount.value})`, value: 'purchase' },
  { slot: 'influncer', label: `أكواد المؤثرين (${influncerCount.value})`, value: 'influncer' },
])

const promoTable = useTemplateRef('poromoTable')
const promocols = [
  { accessorKey: 'code', header: 'الاسم' },
  { accessorKey: 'numberOfDays', header: 'عدد الأيام' },
  {
    accessorKey: 'usedAt',
    header: 'استخدم في',
    cell: ({ row }: { row: any }) => {
      return row.original!.usedAt
        ? new Date(row.original.usedAt).toLocaleDateString('ar-EG', { day: 'numeric', month: 'numeric', year: 'numeric' })
        : 'لم يستخدم'
    },
  },
]
const promoPagination = ref({
  pageIndex: 0,
  pageSize: 5,
})

const purchaseTable = useTemplateRef('purchaseTable')
const purchaseCols = [
  { accessorKey: 'productSku', header: 'النوع' },
  { accessorKey: 'numberOfDays', header: 'عدد الأيام' },
  {
    accessorKey: 'purchaseDate',
    header: 'تاريخ الشراء',
    cell: ({ row }: { row: any }) => {
      return row.original!.purchaseDate
        ? new Date(row.original.purchaseDate).toLocaleDateString('ar-EG', { day: 'numeric', month: 'numeric', year: 'numeric' })
        : 'لم يشتري'
    },
  },
]
const purchasePagination = ref({
  pageIndex: 0,
  pageSize: 5,
})

const influncersTable = useTemplateRef('influncersTable')
const influncerCols = [
  { accessorKey: 'influencerCodeName', header: 'الكود' },
  { accessorKey: 'numberOfDays', header: 'عدد الأيام' },
  { accessorKey: 'category.name', header: 'النوع' },
  {
    accessorKey: 'usedAt',
    header: 'استخدم في',
    cell: ({ row }: { row: any }) => {
      return row.original!.usedAt
        ? new Date(row.original.usedAt).toLocaleDateString('ar-EG', { day: 'numeric', month: 'numeric', year: 'numeric' })
        : 'لم يستخدم'
    },
  },
]
const influncerPagination = ref({
  pageIndex: 0,
  pageSize: 5,
})

const copyToClipboard = async (text: string) => {
  if (!text) return
  try {
    await navigator.clipboard.writeText(text)
    toast.add({ title: 'تم النسخ', color: 'success' })
  } catch {
    toast.add({ title: 'تعذر النسخ', color: 'error' })
  }
}
</script>
