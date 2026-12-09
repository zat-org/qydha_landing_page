<template>
  <AppFormModal
    title="اضافة كود"
    description="اضافة كود"
    :submit-label="APP_LABELS.add"
    :submit-icon="APP_ICONS.add"
    :loading="addREQ.status.value == 'pending'"
    class="max-w-2xl h-[80vh]"
    @submit="CodeForm?.submit()"
    @close="emit('close')"
  >
      <template #body>
        <UForm :state="state as any" :schema="schema" ref="CodeForm" @submit="onSubmit" class="grid grid-cols-2  h-full  gap-4" >
          
         <div class="flex flex-col gap-4 justify-around ">
           <UFormField label="الكود" name="code">
             <UInput v-model="state.code" />
           </UFormField>
           <UFormField label="الفئة" name="categoryId" class="w-full">
             <USelectMenu  v-model="state.categoryId" :items="categoryies"  value-key="id"  class="w-[80%]"   />
           </UFormField>
           
           <UFormField label="عدد الايام" name="numberOfDays">
             <UInput v-model="state.numberOfDays" type="number" />
           </UFormField>
  
           <UFormField label="عدد مرات الاستخدام" name="maxInfluencedUsersCount">
             <UInput v-model="state.maxInfluencedUsersCount" type="number" />
           </UFormField>
         </div>
         <UFormField label="تاريخ الانتهاء" name="expireAt" class="">
          <AsyncDatePicker v-model="state.expireAt" :enable-time="false" />
          </UFormField>
  
        </UForm>
      </template>
  </AppFormModal>
</template>

<script lang="ts" setup>
import {string,object,number,date} from 'yup'
import type { InfluncerCodeCreate } from '~/models/influncerCode';

const emit = defineEmits(['close'])
const appToast = useAppToast()

// refs
const CodeForm =ref<HTMLFormElement>()
const state = reactive<InfluncerCodeCreate>({
  code:"",
  categoryId:0,
  numberOfDays:10,
  expireAt:new Date(),
  maxInfluencedUsersCount:1

})
const   schema =object({
  code:string().required(),
  categoryId:number(),
  numberOfDays:number().required(),
  expireAt:date().required().min(new Date() ,'برجاء ادخال اليوم او تاريخ بعده'),
  maxInfluencedUsersCount:number().required()
})

// submit add new influncer code  
const influncerAPI = useInfluncerCode()
const addREQ = influncerAPI.addInfCode()
const onSubmit =async()=>{
  await addREQ.fetchREQ(state)
  if (addREQ.status.value == "success" ){
    appToast.success('تم اضافة الكود بنجاح')
    emit('close')
  } else if (addREQ.status.value == "error") {
    appToast.fromError(addREQ.error.value)
  }

}
// catergory options 
const categoryAPI = useCategory()
const getREQ = await categoryAPI.getAllCategory()
const categoryies = computed(() => {
  return getREQ.data.value?.map((cat) => ({
    label: cat.categoryName,
    id: cat.id,
  }))
})


</script>

<style>

</style>