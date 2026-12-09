<template>
  <AppFormModal
    title="تعديل اسم اللاعب"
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
        <UFormField label="اسم اللاعب" name="name" required>
          <UInput v-model="state.name" />
        </UFormField>
        <UAlert
          v-if="UpdateREQ.error.value"
          color="error"
          variant="soft"
          icon="i-heroicons-exclamation-triangle"
          :description="toErrorMessage(UpdateREQ.error.value, 'حدث خطأ أثناء تحديث الاسم')"
        />
      </UForm>
    </template>
  </AppFormModal>
</template>

<script lang="ts" setup>
import { object, string } from "yup";
import type { UserPlayer } from "~/models/user";
import { useUserPlayersApi } from "../composables/useUserPlayersApi";

const props = defineProps<{
  player: UserPlayer;
}>();

const emit = defineEmits(["close"]);
const appToast = useAppToast();
const formRef = ref<{ submit: () => void }>();

const state = reactive({ name: props.player.name });

const schema = object({
  name: string().trim().required("برجاء إدخال اسم اللاعب"),
});

const UpdateREQ = useUserPlayersApi().updatePlayerName();

const onSubmit = async () => {
  const playerId = props.player.playerId;
  if (!playerId) {
    appToast.error("تعذر التحديث", "معرف اللاعب غير موجود");
    return;
  }
  await UpdateREQ.fetchREQ(playerId, state.name.trim());
  if (UpdateREQ.status.value === "success") {
    appToast.success("تم التحديث بنجاح");
    emit("close");
  } else if (UpdateREQ.status.value === "error") {
    appToast.error("خطأ في التحديث", toErrorMessage(UpdateREQ.error.value, "حدث خطأ أثناء تحديث الاسم"));
  }
};
</script>
