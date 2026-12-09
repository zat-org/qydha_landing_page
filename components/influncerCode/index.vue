<template>
  <UTable :data="codes" :columns="cols">
    <template #status-cell="{ row }">
      <AppStatusBadge
        :status="new Date(row.original.expireAt) > new Date()"
        :map="activeMap"
        variant="outline"
      />
    </template>
  </UTable>
  <AppPagination v-model:page="page" :total="total" wrapper-class="mt-auto p-4" />
</template>

<script lang="ts" setup async>
import type { AppStatusMeta } from "~/utils/ui";

const getcodesREQ = await useInfluncerCode().getinfluncerCodes();
await getcodesREQ.fetchREQ();

const codes = computed(() => getcodesREQ.data.value?.items);
const page = ref(getcodesREQ.data.value?.currentPage ?? 1);
const total = ref(getcodesREQ.data.value?.totalCount ?? 0);

watch(page, async (newValue) => {
  await getcodesREQ.fetchREQ(newValue);
});

const activeMap: Record<string, AppStatusMeta> = {
  true: { label: "فعال", color: "success" },
  false: { label: "منتهي", color: "error" },
};

const cols = [
  { accessorKey: "code", header: "الكود" },
  { accessorKey: "numberOfDays", header: "عدد الأيام" },
  { accessorKey: "usedCount", header: "عدد مرات الاستخدام" },
  { accessorKey: "status", header: "الحالة" },
  { accessorKey: "categoryName", header: "الفئة" },
];
</script>
