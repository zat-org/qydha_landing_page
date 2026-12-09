<template>
  <AppFormModal
    title="إضافة لاعب"
    description="أضف لاعباً إلى قائمتك"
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
        <UFormField label="اسم اللاعب" name="name" required>
          <UInput v-model="state.name" placeholder="اسم اللاعب" />
        </UFormField>
        <UFormField label="الصورة" name="image">
          <input
            type="file"
            accept=".png,.jpg,.jpeg,image/*"
            class="block w-full text-sm"
            @change="onImageChange"
          />
        </UFormField>
        <img
          v-if="previewUrl"
          :src="previewUrl"
          alt="معاينة"
          class="h-24 w-24 rounded-full object-cover"
        />
        <UAlert
          v-if="AddREQ.error.value"
          color="error"
          variant="soft"
          icon="i-heroicons-exclamation-triangle"
          :description="toErrorMessage(AddREQ.error.value, 'حدث خطأ أثناء إضافة اللاعب')"
        />
      </UForm>
    </template>
  </AppFormModal>
</template>

<script lang="ts" setup>
import { object, string } from "yup";
import { useUserPlayersApi } from "../composables/useUserPlayersApi";

const props = defineProps<{
  existingNames: string[];
}>();

const emit = defineEmits(["close"]);
const appToast = useAppToast();
const formRef = ref<{ submit: () => void }>();
const previewUrl = ref("");
const imageFile = ref<File | null>(null);

const state = reactive({ name: "" });

const schema = computed(() =>
  object({
    name: string()
      .trim()
      .required("برجاء إدخال اسم اللاعب")
      .max(50, "الاسم يجب ألا يتجاوز 50 حرفاً")
      .test(
        "unique-name",
        "يوجد لاعب بهذا الاسم",
        (value) => {
          if (!value) return true;
          const normalized = value.trim().toLowerCase();
          return !props.existingNames.some(
            (n) => n.trim().toLowerCase() === normalized,
          );
        },
      ),
  }),
);

const AddREQ = useUserPlayersApi().addPlayer();

function onImageChange(event: Event) {
  const file = (event.target as HTMLInputElement).files?.item(0) ?? null;
  imageFile.value = file;
  previewUrl.value = "";
  if (file) {
    const reader = new FileReader();
    reader.onload = (e) => {
      previewUrl.value = e.target?.result as string;
    };
    reader.readAsDataURL(file);
  }
}

const onSubmit = async () => {
  await AddREQ.fetchREQ(state.name.trim(), imageFile.value);
  if (AddREQ.status.value === "success") {
    appToast.success("تمت الإضافة بنجاح", `تمت إضافة اللاعب "${state.name.trim()}"`);
    emit("close");
  } else if (AddREQ.status.value === "error") {
    appToast.error("خطأ في الإضافة", toErrorMessage(AddREQ.error.value, "حدث خطأ أثناء إضافة اللاعب"));
  }
};
</script>
