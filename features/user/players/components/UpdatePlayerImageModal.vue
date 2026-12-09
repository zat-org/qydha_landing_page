<template>
  <AppFormModal
    title="تغيير صورة اللاعب"
    :description="props.player.name"
    :loading="UpdateREQ.status.value === 'pending'"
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
        <div class="flex items-center gap-4">
          <img
            v-if="previewUrl || props.player.url"
            :src="previewUrl || props.player.url || undefined"
            alt=""
            class="h-24 w-24 rounded-full object-cover"
          />
          <UFormField label="الصورة" name="image" required>
            <input
              type="file"
              accept=".png,.jpg,.jpeg,image/*"
              class="block w-full text-sm"
              @change="onImageChange"
            />
          </UFormField>
        </div>
        <UAlert
          v-if="UpdateREQ.error.value"
          color="error"
          variant="soft"
          icon="i-heroicons-exclamation-triangle"
          :description="toErrorMessage(UpdateREQ.error.value, 'حدث خطأ أثناء تحديث الصورة')"
        />
      </UForm>
    </template>
  </AppFormModal>
</template>

<script lang="ts" setup>
import { mixed, object } from "yup";
import type { UserPlayer } from "~/models/user";
import { useUserPlayersApi } from "../composables/useUserPlayersApi";

const props = defineProps<{
  player: UserPlayer;
}>();

const emit = defineEmits(["close"]);
const appToast = useAppToast();
const formRef = ref<{ submit: () => void }>();
const previewUrl = ref("");

const state = reactive({ image: null as File | null });

const schema = object({
  image: mixed<File>()
    .required("برجاء اختيار صورة")
    .test("is-file", "برجاء اختيار صورة", (value) => value instanceof File),
});

const UpdateREQ = useUserPlayersApi().updatePlayerImage();

function onImageChange(event: Event) {
  const file = (event.target as HTMLInputElement).files?.item(0) ?? null;
  state.image = file;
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
  const playerId = props.player.playerId;
  if (!playerId || !state.image) return;

  await UpdateREQ.fetchREQ(playerId, state.image);
  if (UpdateREQ.status.value === "success") {
    appToast.success("تم تحديث الصورة");
    emit("close");
  } else if (UpdateREQ.status.value === "error") {
    appToast.error("خطأ في التحديث", toErrorMessage(UpdateREQ.error.value, "حدث خطأ أثناء تحديث الصورة"));
  }
};
</script>
