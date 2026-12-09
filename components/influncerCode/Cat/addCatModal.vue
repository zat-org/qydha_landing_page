<template>
  <AppFormModal
    title="اضافة فئة"
    description="اضافة فئة"
    :submit-label="APP_LABELS.add"
    :submit-icon="APP_ICONS.add"
    :loading="addCatreq.status.value == 'pending'"
    @submit="CatForm?.submit()"
    @close="emit('close')"
  >
    <template #body>      
      <UForm :state="state" :schema="schema"  ref="CatForm" @submit="onsubmit">
        <UFormField label="اسم الفئة" name="categoryName">
          <UInput v-model="state.categoryName" />
        </UFormField>
        <UFormField label=" عدد مرات الاستخدام" name="maxCodesPerUserInGroup">
          <UInput v-model="state.maxCodesPerUserInGroup" />
        </UFormField>
      </UForm>
    </template>
  </AppFormModal>
</template>

<script lang="ts" setup>
import {string,object,number,date} from 'yup'
import type { CategoryCreate,  } from '~/models/influncerCode';
const emit = defineEmits(['close'])

const CatForm =ref()
const state = reactive<CategoryCreate>({
  categoryName: "",
  maxCodesPerUserInGroup: 1
})
const schema =object({
  categoryName: string().required ("برجاء ادخال اسم الفئة"),
  maxCodesPerUserInGroup: number().required("عدد المرات المتاحة للاستخدام").min(1,"اصغر رقم متاح هو 1")
})
const addCatreq = useCategory().addCategory()
const onsubmit = async () => {
  await addCatreq.fetchREQ(state)
  if (addCatreq.status.value == "success") {
    emit('close')
  }
}
</script>

<style>

</style> 