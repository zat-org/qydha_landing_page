<template>
  <AppAsyncState
    :loading="pending"
    :error="error"
    :empty="!faqs.length"
    loading-text="جاري تحميل الأسئلة..."
    error-title="خطأ في تحميل الأسئلة"
    empty-icon="i-heroicons-question-mark-circle"
    empty-message="لا توجد أسئلة شائعة"
    :empty-action-label="canMutate ? 'إضافة سؤال' : undefined"
    @retry="emit('refresh')"
    @empty-action="emit('add')"
  >
  <div class="space-y-3">
    <article
      v-for="faq in faqs"
      :key="faq.id"
      class="rounded-xl border border-gray-200 bg-gray-50/80 p-4 dark:border-gray-800 dark:bg-gray-950/40"
    >
      <div
        class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between"
      >
        <div class="min-w-0 space-y-2">
          <UBadge color="neutral" variant="outline" size="xs">
            ترتيب {{ faq.appearOrder }}
          </UBadge>
          <p class="font-semibold text-gray-900 dark:text-gray-100">
            {{ faq.question }}
          </p>
          <p
            class="whitespace-pre-wrap text-sm text-gray-600 dark:text-gray-300"
          >
            {{ faq.answer }}
          </p>
        </div>
        <AppRowActions
          v-if="canMutate"
          variant="soft"
          :edit-label="APP_LABELS.edit"
          :delete-label="APP_LABELS.delete"
          :deleting="deletePending && deletingId === faq.id"
          @edit="emit('edit', faq)"
          @delete="emit('delete', faq)"
        />
      </div>
    </article>
  </div>
  </AppAsyncState>
</template>

<script lang="ts" setup>
import type { TournamentFaq } from "~/features/tournament/models/faq";

defineProps<{
  faqs: TournamentFaq[];
  canMutate: boolean;
  pending: boolean;
  error: { message?: string } | null;
  deletingId: string | null;
  deletePending: boolean;
}>();

const emit = defineEmits<{
  refresh: [];
  add: [];
  edit: [faq: TournamentFaq];
  delete: [faq: TournamentFaq];
}>();
</script>
