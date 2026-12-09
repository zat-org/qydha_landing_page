<template>
  <AppFormModal
    title="بدء تنظيم مراحل ومجموعات البطولة"
    description="هل أنت متأكد من بدء تنظيم البطولة؟"
    submit-label="تأكيد والبدء"
    :submit-icon="APP_ICONS.confirm"
    @submit="confirm"
    @close="cancel"
  >
    <template #body>
      <div class="space-y-3">
        <p class="text-sm text-gray-700 dark:text-gray-300">
          سيقوم النظام تلقائياً بتوزيع الفرق وإنشاء المجموعات:
        </p>
        <UAlert
          v-if="hasPlaces"
          color="info"
          variant="soft"
          title="مرحلة التصفيات مفعلة"
          description="تم العثور على أماكن تصفيات. سيتم توزيع الفرق المخصصة لأماكن التصفيات عبر أيام ومجموعات التصفيات تلقائياً."
        />
        <UAlert
          v-else
          color="info"
          variant="soft"
          title="نهائيات مباشرة"
          description="لا توجد أماكن تصفيات. سيتم ربط الفرق المؤهلة بالنهائي مباشرة."
        />
      </div>
    </template>
  </AppFormModal>
</template>

<script lang="ts" setup>
import { useTournamentPlaces } from "~/features/tournament/composables/useTournamentPlaces";
import { useSingleTournament } from "~/features/tournament/detail/composables/api/useSingleTournament";

const props = defineProps<{
  tournamentId: string;
}>();

const tourREQ = await useSingleTournament().getSingelTournament(
  props.tournamentId,
);
const { hasPlaces } = useTournamentPlaces(() => tourREQ.data.value);

const emit = defineEmits<{
  close: [boolean];
}>();

const cancel = () => {
  emit("close", false);
};

const confirm = () => {
  emit("close", true);
};
</script>
