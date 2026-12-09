<template>
  <AppFormModal
    title="إضافة حساب برمجي جديد"
    :submit-label="APP_LABELS.add"
    :loading="addREQ.status.value == 'pending'"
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
        <UFormField label="الصلاحيات" name="permissions" class="w-full">
          <USelectMenu v-model="state.permissions" :items="permissions" multiple class="w-full" />
        </UFormField>
      </UForm>
    </template>
  </AppFormModal>
</template>

<script lang="ts" setup>
import { array, object, string } from 'yup'
import type { IServiceAccountCreate } from '~/models/serviceAccount';
const emit = defineEmits(['close'])
const appToast = useAppToast()

const AddForm = ref<HTMLFormElement>()
const state = reactive<IServiceAccountCreate>({
  name: '', description: '', permissions: []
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
const addREQ = await useServiceAccount().addServiceAccount()
const onSubmit = async () => {
  await addREQ.fetchREQ(state)
  if (addREQ.status.value == 'success') {
    appToast.success('تم إضافة الحساب بنجاح')
    emit('close')
  }
}
</script>
