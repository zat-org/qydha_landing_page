<template>
  <UCard>
    <template #header>
      <div class="flex justify-between items-center gap-4">
        <AppSearchInput v-model="query" :debounce="400" placeholder="البحث بالاسم او الرقم او الهاتف" class="flex-1" />
        <div>
          <p>البحث الدقيق</p>
          <USwitch v-model="exactSearch" />
        </div>
        <AppSelectFilter :items="roleOptions" v-model="roleFilter" class="w-40" />
        <p>{{ items?.toLocaleString() }} مستخدم</p>
      </div>
    </template>
      <AppLoadingState v-if="usersREQ.status.value == 'pending' && !rows" size="lg" />

      <UTable
        v-else
        v-model:sorting="sorting"
        :data="rows"
        :columns="cols"
        :sorting-options="{ manualSorting: true }"
      >
        <template #phone-cell="{ row }">
  
          <p>{{ `${(row.original.phone as string).replace('+', '')}+` }}</p>
        </template>
        <template #roles-cell="{ row }" dir="ltr">
          <div class="flex  gap-2 items-center">
  
            <UBadge v-for="role in row.original.roles" variant="outline"
              :icon="new Date(row.original.expireDate).getTime() > new Date().getTime() && role == 'User' ? 'i-heroicons-star-16-solid' : ''"
              :label="userApi.getUserRoleLabel(role)"
              :color="userApi.getUserRoleColor(role)">
            </UBadge>
          </div>
        </template>
        <template #action-cell="{ row }" dir="ltr">
          <UFieldGroup>
            <UButton color="primary" variant="outline" size="md" icon="i-heroicons-eye"
              :to="`/user/${row.original.id}`" />
            <UButton color="secondary" variant="outline" size="md" icon="i-heroicons-clipboard"
              @click="copyToClipboard(row.original.id)" />
          </UFieldGroup>
        </template>
      </UTable>
      <AppPagination v-model:page="page" :total="items" />
  </UCard>
</template>

<script lang="ts" setup>
import type { User } from "~/models/user";
import type { UsersOrderBy, UsersOrderDirection } from "~/composables/users";

const userApi = useUsers()
const UButton = resolveComponent('UButton')
const UBadge = resolveComponent('UBadge')

const COLUMN_ORDER_BY: Record<string, UsersOrderBy> = {
  username: "Username",
  expireDate: "SubscriptionDays",
};

const ORDER_BY_COLUMN: Record<UsersOrderBy, string> = {
  Username: "username",
  SubscriptionDays: "expireDate",
};

function isUsersOrderBy(value: unknown): value is UsersOrderBy {
  return value === "Username" || value === "SubscriptionDays";
}

function getErrorStatus(err: unknown): number | undefined {
  const e = err as {
    statusCode?: number;
    status?: number;
    response?: { status?: number };
  } | null;
  return e?.statusCode ?? e?.status ?? e?.response?.status;
}

function sortingFromQuery(orderBy: unknown, orderDirection: unknown) {
  if (!isUsersOrderBy(orderBy)) return [];
  return [
    {
      id: ORDER_BY_COLUMN[orderBy],
      desc: orderDirection === "DESC",
    },
  ];
}

function sortParamsFromSorting(state: { id: string; desc: boolean }[]) {
  const active = state[0];
  if (!active) {
    return {
      orderBy: undefined as UsersOrderBy | undefined,
      orderDirection: undefined as UsersOrderDirection | undefined,
    };
  }
  const orderBy = COLUMN_ORDER_BY[active.id];
  if (!orderBy) {
    return {
      orderBy: undefined as UsersOrderBy | undefined,
      orderDirection: undefined as UsersOrderDirection | undefined,
    };
  }
  return {
    orderBy,
    orderDirection: (active.desc ? "DESC" : "ASC") as UsersOrderDirection,
  };
}

type SortableColumn = {
  getIsSorted: () => false | "asc" | "desc";
  toggleSorting: (desc?: boolean, isMulti?: boolean) => void;
};

function sortHeader(label: string) {
  return ({ column }: { column: SortableColumn }) => {
    const isSorted = column.getIsSorted();
    const icon =
      isSorted === "asc"
        ? "i-heroicons-bars-arrow-up"
        : isSorted === "desc"
          ? "i-heroicons-bars-arrow-down"
          : "i-heroicons-arrows-up-down";
    const ariaLabel =
      isSorted === "asc"
        ? `ترتيب ${label} تصاعدياً`
        : isSorted === "desc"
          ? `ترتيب ${label} تنازلياً`
          : `ترتيب حسب ${label}`;
    return h(UButton, {
      color: isSorted ? "primary" : "neutral",
      variant: "soft",
      label,
      trailingIcon: icon,
      class: "cursor-pointer",
      "aria-label": ariaLabel,
      title: ariaLabel,
      onClick: () =>
        column.toggleSorting(column.getIsSorted() === "asc", false),
    });
  };
}

// definePageMeta({
//   keepAlive: true,
//   scrollPos: 0,
// });
const usersREQ = await useUsers().getAllUsers();

// await usersREQ.fetchREQ("",);
const route = useRoute();
const router = useRouter();
const query = ref(route.query.search?.toString() || "");

const appToast = useAppToast();
const exactSearch = ref<boolean>(route.query.exact === "true" || true);
const roleFilter = ref<string>((route.query.role as string) || "User");
const page = ref(
  (route.query.page ? +route.query.page : 1) || usersREQ.data.value?.currentPage!
);
const sorting = ref(
  sortingFromQuery(route.query.orderBy, route.query.orderDirection),
);
const items = ref<number>();

const lastGood = ref<{
  rows: User[] | undefined;
  totalCount: number | undefined;
  search: string;
  page: number;
  exact: boolean;
  role: string;
  sorting: { id: string; desc: boolean }[];
} | null>(null);
const restoringGrid = ref(false);

function rememberSuccessfulGrid() {
  lastGood.value = {
    rows: usersREQ.data.value?.items,
    totalCount: usersREQ.data.value?.totalCount,
    search: query.value,
    page: page.value,
    exact: exactSearch.value,
    role: roleFilter.value,
    sorting: sorting.value.map((entry) => ({ ...entry })),
  };
}

function restoreLastGoodGrid() {
  if (!lastGood.value) return;
  restoringGrid.value = true;
  query.value = lastGood.value.search;
  page.value = lastGood.value.page;
  exactSearch.value = lastGood.value.exact;
  roleFilter.value = lastGood.value.role;
  sorting.value = lastGood.value.sorting.map((entry) => ({ ...entry }));
  items.value = lastGood.value.totalCount;
  const { orderBy, orderDirection } = sortParamsFromSorting(sorting.value);
  void router.replace({
    query: {
      search: query.value || undefined,
      page: page.value.toString(),
      exact: `${exactSearch.value}`,
      role: roleFilter.value,
      orderBy: orderBy,
      orderDirection: orderBy ? orderDirection : undefined,
    },
  });
  nextTick(() => {
    restoringGrid.value = false;
  });
}

async function syncUsersList() {
  const { orderBy, orderDirection } = sortParamsFromSorting(sorting.value);
  await router.replace({
    query: {
      search: query.value || undefined,
      page: page.value.toString(),
      exact: `${exactSearch.value}`,
      role: roleFilter.value,
      orderBy: orderBy,
      orderDirection: orderBy ? orderDirection : undefined,
    },
  });
  await usersREQ.fetchREQ(
    query.value,
    page.value,
    exactSearch.value,
    roleFilter.value,
    orderBy,
    orderDirection,
  );

  const status = getErrorStatus(usersREQ.error.value);
  if (usersREQ.error.value) {
    if (status === 400) {
      console.error("Invalid users grid filter", usersREQ.error.value);
      appToast.fromError(usersREQ.error.value, "تعذر تطبيق التصفية");
    }
    restoreLastGoodGrid();
    return;
  }

  rememberSuccessfulGrid();
  items.value = usersREQ.data.value?.totalCount;
}

await syncUsersList();
if (items.value == null) {
  items.value = lastGood.value?.totalCount ?? usersREQ.data.value?.totalCount;
}


const copyToClipboard = (text: string) => {
  navigator.clipboard.writeText(text);
  appToast.success('تم النسخ', 'تم النسخ بنجاح');
};

const rows = computed(() => {
  return lastGood.value?.rows ?? usersREQ.data.value?.items;
});
const cols = [
  // { accessorKey: "id", header: "#" },
  {
    accessorKey: "username",
    header: sortHeader("الاسم"),
  },
  { accessorKey: "phone", header: "رقم الهاتف", enableSorting: false },
  { accessorKey: "roles", header: "الفئة", enableSorting: false },
  { id: "action", header: "الاجراءات", enableSorting: false },
  {
    accessorKey: "expireDate",
    header: sortHeader("الاشتركات"),
    cell: ({ row }: { row: any }) => {
      return h(UBadge, {
        color: 'neutral',
        variant: 'outline',
        label: row.original.expireDate ? (new Date(row.original.expireDate).getTime() > new Date().getTime() ? `${Math.ceil((new Date(row.original.expireDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24))} يوم` : 'منتهي') : 'لا يوجد',
        icon: 'i-heroicons-calendar',
        class: 'mx-1',
      })
    }
  }

];

watch([page, query, exactSearch, roleFilter, sorting], async (newValue, oldValue) => {
  if (restoringGrid.value) return;

  const filtersChanged =
    oldValue[1] !== newValue[1] ||
    oldValue[2] !== newValue[2] ||
    oldValue[3] !== newValue[3];
  const sortChanged =
    JSON.stringify(oldValue[4]) !== JSON.stringify(newValue[4]);
  if ((filtersChanged || sortChanged) && page.value !== 1) {
    page.value = 1;
    return;
  }

  await syncUsersList();
}, { deep: true });

const roleOptions = [
  { value: "SuperAdmin", label: "الادمن" },
  { value: "StaffAdmin", label: "الاستف" },
  { value: "User", label: "مستخدمين" },
  { value: "Organizer", label: "منظم بطوله" },
  { value: "Streamer", label: "الاستريمر" },
];
</script>

<style></style>
