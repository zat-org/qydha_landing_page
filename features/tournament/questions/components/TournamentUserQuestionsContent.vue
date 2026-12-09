<template>
  <div class="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end">
    <UFormField class="min-w-0 flex-1" label="بحث في السؤال أو اسم المرسل">
      <AppSearchInput
        v-model="search"
        :debounce="500"
        placeholder="ابحث..."
        maxlength="100"
      />
    </UFormField>
    <AppPagination
      v-model:page="pageNumber"
      :total="totalCount"
      :items-per-page="pageSize"
      hide-on-single-page
      wrapper-class=""
    />
  </div>

  <AppAsyncState
    :loading="pending"
    :error="error"
    loading-text="جاري تحميل الأسئلة..."
    error-title="خطأ في تحميل الأسئلة"
    @retry="emit('refresh')"
  >
  <UTable :data="items" :columns="cols" hover class="flex-1">
    <template #empty>
      <AppEmptyState
        icon="i-heroicons-chat-bubble-left-right"
        message="لا توجد أسئلة"
      />
    </template>

    <template #sender-cell="{ row }">
      <div class="flex items-center gap-2">
        <UAvatar
          :src="row.original.sentBy.avatarUrl ?? undefined"
          :alt="row.original.sentBy.username"
          size="sm"
        />
        <div class="min-w-0">
          <p class="truncate text-sm font-medium">
            {{ row.original.sentBy.name || row.original.sentBy.username }}
          </p>
          <p class="truncate text-xs text-gray-500">
            @{{ row.original.sentBy.username }}
          </p>
        </div>
      </div>
    </template>

    <template #question-cell="{ row }">
      <p class="max-w-md whitespace-pre-wrap text-sm">
        {{ row.original.question }}
      </p>
    </template>

    <template #sentAt-cell="{ row }">
      {{ formatDateTime(row.original.sentAt) }}
    </template>

    <template #status-cell="{ row }">
      <UBadge
        :color="row.original.answeredAt ? 'success' : 'warning'"
        variant="soft"
        size="sm"
      >
        {{ row.original.answeredAt ? "تم الرد" : "بانتظار الرد" }}
      </UBadge>
      <p
        v-if="row.original.answeredAt"
        class="mt-1 text-xs text-gray-500 dark:text-gray-400"
      >
        {{ formatDateTime(row.original.answeredAt) }}
      </p>
    </template>

    <template #actions-cell="{ row }">
      <AppRowActions
        v-if="canMutate"
        variant="soft"
        size="sm"
        :show-edit="false"
        :delete-label="APP_LABELS.delete"
        :deleting="deletePending && deletingId === row.original.id"
        @delete="emit('delete', row.original)"
      >
        <template #before>
          <UButton
            v-if="!row.original.answeredAt"
            label="تم الرد"
            color="success"
            variant="soft"
            :icon="APP_ICONS.success"
            :loading="answerPending && answeringId === row.original.id"
            @click="emit('answer', row.original.id)"
          />
          <UButton
            v-else
            label="إضافة كسؤال شائع"
            color="primary"
            variant="soft"
            icon="i-heroicons-question-mark-circle"
            @click="emit('create-faq', row.original)"
          />
        </template>
      </AppRowActions>
    </template>
  </UTable>

  <AppPagination
    v-model:page="pageNumber"
    :total="totalCount"
    :items-per-page="pageSize"
    hide-on-single-page
  />
  </AppAsyncState>
</template>

<script lang="ts" setup>
import type { TournamentUserQuestion } from "~/features/tournament/models/userQuestion";
import { formatDateTime } from "~/utils/formatDate";

defineProps<{
  items: TournamentUserQuestion[];
  totalCount: number;
  pageNumber: number;
  pageSize: number;
  pending: boolean;
  error: { message?: string } | null;
  canMutate: boolean;
  answeringId: string | null;
  deletingId: string | null;
  answerPending: boolean;
  deletePending: boolean;
}>();

const pageNumber = defineModel<number>("pageNumber", { required: true });
const search = ref("");

const emit = defineEmits<{
  refresh: [];
  search: [value: string];
  answer: [questionId: string];
  "create-faq": [question: TournamentUserQuestion];
  delete: [question: TournamentUserQuestion];
}>();

const cols = [
  { accessorKey: "sender", header: "المرسل" },
  { accessorKey: "question", header: "السؤال" },
  { accessorKey: "sentAt", header: "تاريخ الإرسال" },
  { accessorKey: "status", header: "الحالة" },
  { accessorKey: "actions", header: APP_LABELS.actions },
];

watch(search, (value) => emit("search", value));
</script>
