<template>
  <AppFormModal
    title="مسح المستخدم"
    description="سيتم مسح جميع البيانات الخاصة بك"
    :submit-label="APP_LABELS.delete"
    :submit-icon="APP_ICONS.delete"
    submit-color="error"
    :cancel-label="APP_LABELS.back"
    @submit="form?.submit()"
    @close="emit('close')"
  >
    <template #body>
      <UForm :state="state" :schema="schema" ref="form" @submit="onSubmit">
        <UFormField name="password" label="كلمة المرور" help="سيتم مسح جميع البيانات الخاصة بك">
          <UInput v-model="state.password" type="password" />
        </UFormField>
      </UForm>
    </template>
  </AppFormModal>
</template>

<script lang="ts" setup>
import { object, string } from "yup"
const emit = defineEmits(['close'])
const form = ref<HTMLFormElement>()
const authApi = useAuth()
const state = reactive({ password: "" })
const schema = object({ password: string().required("برجاء ادخال كلمة المرور") })

const logoutReq = authApi.logout()
const onSubmit = async () => {
  emit('close')
  await logoutReq.fetchREQ()
  if (logoutReq.status.value == "success") {
    navigateTo('/')
  }
}
</script>
