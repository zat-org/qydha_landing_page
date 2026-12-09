<template>
  <AppFormDrawer
    v-model:open="open"
    title="تعديل الروند"
    submit-label="حفظ التعديلات"
    :loading="isUpdatePending"
    @submit="handleSubmit"
  >
    <template #description>
      تحديث وقت البدء
      <span
        v-if="round?.name"
        class="font-semibold text-gray-700 dark:text-gray-200"
      >
        — {{ round.name }}
      </span>
    </template>

    <template #body>
      <div class="flex min-h-0 flex-col px-4 py-4">
        <UForm ref="form" :schema="schema" :state="formState" class="flex flex-col gap-6">
          <div
            class="space-y-4 rounded-2xl border border-gray-200/90 bg-white/60 p-4 dark:border-gray-800 dark:bg-gray-900/35"
          >
            <h3 class="text-base font-bold text-gray-900 dark:text-white">الجدولة</h3>
            <UFormField label="تاريخ ووقت البدء" name="startAt">
              <div
                class="rounded-xl border border-gray-200/90 bg-gray-50/50 p-3 dark:border-gray-800 dark:bg-gray-900/40"
              >
                <AsyncDatePicker v-model="formState.startAt" class="w-full" />
              </div>
            </UFormField>
          </div>
        </UForm>
      </div>
    </template>
  </AppFormDrawer>
</template>

<script lang="ts" setup>
import { object, string } from "yup";
import type { RoundGroupDetails } from "~/features/tournament/models/group";
import type { TournamentRoundUpdate } from "~/features/tournament/models/tournamentRound";
import { useGroup } from "~/features/tournament/group/composables/group";

const props = defineProps<{
  round: RoundGroupDetails["rounds"][0] | null;
  tourId: string;
  groupId: string;
}>();

const emit = defineEmits<{
  (e: "updated"): void;
}>();

const open = ref(false);
const appToast = useAppToast();

const formatDateTimeForInput = (isoString: string): string => {
  if (!isoString) return "";
  const date = new Date(isoString);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return `${year}-${month}-${day}T${hours}:${minutes}`;
};

const convertToISO = (localDateTime: string): string => {
  if (!localDateTime) return "";
  return new Date(localDateTime).toISOString();
};

const formState = ref({
  startAt: props.round ? formatDateTimeForInput(props.round.startAt) : "",
});

watch(
  () => props.round,
  (newRound) => {
    if (newRound) {
      formState.value = {
        startAt: formatDateTimeForInput(newRound.startAt),
      };
    }
  },
  { deep: true, immediate: true },
);

const schema = object({
  startAt: string().required("تاريخ البدء مطلوب"),
});

const form = useTemplateRef("form");
const updateRoundREQ = useGroup().updateTournamentRound();

const isUpdatePending = computed(() => updateRoundREQ.status.value === "pending");

const handleSubmit = async () => {
  try {
    await form.value?.validate();

    if (!props.round) {
      appToast.error("خطأ", "الروند غير موجود");
      return;
    }

    const updateData: TournamentRoundUpdate = {
      startAt: convertToISO(formState.value.startAt),
      gameSettings: { ...props.round.gameSettings },
    };

    await updateRoundREQ.fetchREQ(
      props.tourId,
      props.round.id,
      props.groupId,
      updateData,
    );

    if (updateRoundREQ.status.value === "success") {
      appToast.success("نجح التحديث", "تم تحديث الروند بنجاح");
      open.value = false;
      emit("updated");
    } else if (updateRoundREQ.error.value) {
      appToast.error("خطأ في التحديث", updateRoundREQ.error.value.message ||
          "حدث خطأ أثناء تحديث الروند");
    }
  } catch (error) {
    console.error("Validation error:", error);
    appToast.error("خطأ في التحقق", "يرجى التحقق من البيانات المدخلة");
  }
};

defineExpose({
  open,
});
</script>
