<template>
  <AppFormModal
    title="إضافة مكان تصفيات"
    description="سيُنشأ مكان تصفيات وتُضاف طاولاته تلقائياً"
    :submit-label="APP_LABELS.add"
    :submit-icon="APP_ICONS.add"
    :loading="AddREQ.status.value === 'pending'"
    @submit="formRef?.submit()"
    @close="emit('close')"
  >
    <template #body>
      <UForm
        :state="state"
        :schema="schema"
        ref="formRef"
        class="space-y-4"
        @submit="onSubmit"
      >
        <PlaceFormFields v-model="state" />
        <UAlert
          v-if="AddREQ.error.value"
          color="error"
          variant="soft"
          icon="i-heroicons-exclamation-triangle"
          :description="toErrorMessage(AddREQ.error.value, 'حدث خطأ أثناء إضافة المكان')"
        />
      </UForm>
    </template>
  </AppFormModal>
</template>

<script lang="ts" setup>
import { object, string, number } from "yup";
import { createEmptyTournamentPlace } from "~/features/tournament/models/place";
import PlaceFormFields from "./PlaceFormFields.vue";
import { useTournamentPlacesApi } from "~/features/tournament/places/composables/useTournamentPlacesApi";

const props = defineProps<{
  tourId: string;
}>();

const emit = defineEmits(["close"]);
const appToast = useAppToast();
const formRef = ref<{ submit: () => void }>();
const state = reactive(createEmptyTournamentPlace());

const schema = object({
  locationDescription: string()
    .required("وصف المكان مطلوب")
    .max(255, "وصف المكان يجب ألا يتجاوز 255 حرفاً"),
  location: object({ latitude: number(), longitude: number() }).test(
    "place-location-selected",
    "يرجى اختيار موقع المكان",
    (value) => !!value && value.latitude !== 0 && value.longitude !== 0,
  ),
  startAt: string().required("تاريخ بداية المكان مطلوب"),
  endAt: string()
    .required("تاريخ نهاية المكان مطلوب")
    .test(
      "end-after-start",
      "تاريخ النهاية يجب أن يكون بعد البداية أو مساوياً له",
      function (value) {
        const start = this.parent.startAt as string | undefined;
        if (!value || !start) return true;
        return new Date(value).getTime() >= new Date(start).getTime();
      },
    ),
  availableTablesCount: number()
    .typeError("عدد الطاولات مطلوب")
    .required("عدد الطاولات مطلوب")
    .min(1, "يجب أن يكون عدد الطاولات على الأقل 1"),
  competingTeamsCount: number()
    .typeError("عدد الفرق المتنافسة مطلوب")
    .required("عدد الفرق المتنافسة مطلوب")
    .min(1, "يجب أن يكون عدد الفرق المتنافسة أكبر من صفر"),
});

const AddREQ = useTournamentPlacesApi().addPlace();

const onSubmit = async () => {
  await AddREQ.fetchREQ(props.tourId, { ...state });
  if (AddREQ.status.value === "success") {
    appToast.success("تمت الإضافة بنجاح", `تم إضافة المكان "${state.locationDescription}"`);
    emit("close");
  } else if (AddREQ.status.value === "error") {
    appToast.error("خطأ في الإضافة", toErrorMessage(AddREQ.error.value, "حدث خطأ أثناء إضافة المكان"));
  }
};
</script>
