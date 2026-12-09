<template>
  <AppFormModal
    title="تعديل الحساب البرمجي"
    :description="serviceAccount.name"
    :loading="updateREQ.status.value == 'pending'"
    @submit="AddForm?.submit()"
    @close="emit('close')"
  >
    <template #body>
      <UForm :state="state" :schema="schema" ref="AddForm" class="space-y-4" @submit="onSubmit">
        <UFormField label="الاسم" name="name">
          <UInput v-model="state.name" />
        </UFormField>
        <UFormField label="الوصف" name="description">
          <UInput v-model="state.description" />
        </UFormField>
        <UFormField label="الصلاحيات" name="permissions">
          <USelectMenu v-model="state.permissions" :items="permissions" multiple class="w-full" />
        </UFormField>
      </UForm>
    </template>
  </AppFormModal>
</template>

<script lang="ts" setup>
import { array, object, string } from 'yup'
import type { IServiceAccount, IServiceAccountCreate } from '~/models/serviceAccount';
const emit = defineEmits(['close'])
const appToast = useAppToast()
const props = defineProps<{ serviceAccount: IServiceAccount }>()

const AddForm = ref<HTMLFormElement>()
const state = reactive<IServiceAccountCreate>({
  name: props.serviceAccount.name,
  description: props.serviceAccount.description,
  permissions: props.serviceAccount.permissions
})
const schema = object({
  name: string().required('برجاء ادخال الاسم'),
  description: string(),
  permissions: array().of(string()).min(1, 'برجاء اختيار صلاحية واحدة على الأقل')
})
const permissionREQ = await useServiceAccount().getPermissions()
const permissions = computed(() => {
  return permissionREQ.data.value?.permissions
})
const updateREQ = await useServiceAccount().updateServiceAccount()

const onSubmit = async () => {
  await updateREQ.fetchREQ(props.serviceAccount.id, state)
  if (updateREQ.status.value == 'success') {
    appToast.success('تم تعديل الحساب بنجاح')
    emit('close')
  }
}
</script>
