<template>
  <AppFormModal
    title="اضافة مرسلة"
    description="اضافة مرسلة جديدة"
    :submit-label="APP_LABELS.add"
    :submit-icon="APP_ICONS.add"
    :loading="AddREQ.status.value == 'pending'"
    @submit="AddForm?.submit()"
    @close="emit('close')"
  >
    <template #body>
      <UForm :state="state" :schema="schema" ref="AddForm" @submit="onSubmit" class=" flex flex-col gap-5 ">
        <UFormField label="النموذج" name="templateName">
          <USelect v-model="state.templateName" :items="templates" class="w-full" ></USelect>
        </UFormField>
        <div class="flex gap-2 justify-between items-center">

          <UFormField label="رقم الهاتف" name="phonesNumbers">
            <AsyncPhoneInput v-model="phoneinput" dir="ltr" />
           
          </UFormField>
          <UButton type="button" label="add phone" @click="AddphoneNumber" class="h-full" />
        </div>

        <div dir="ltr" class="h-40 w-full overflow-y-auto p-4 bg-gray-50 rounded-lg border border-gray-200">
          <div class="flex flex-wrap gap-2">
            <UBadge v-for="(ph, index) in state.phonesNumbers" :key="index" :label="ph"
              class="flex items-center gap-2 px-3 py-1.5">
              {{ ph }}

              <button type="button" @click="() => state.phonesNumbers.splice(index, 1)"
                class="ml-2 hover:text-red-500 duration-300 transition-all">
                <IconDelete class="text-xl"></IconDelete>
              </button>
            </UBadge>
          </div>
        </div>
        <UFormField label="الرقم المرسل " name="senderPhone">
          <USelect :items="phoneOptions" v-model="state.senderPhone"></USelect>
        </UFormField>
      </UForm>
    </template>
  </AppFormModal>
</template>

<script lang="ts" setup>
import { array, object, string } from "yup";
import { senderPhone, type WhatsappMessageCreateI } from "~/models/marketing";

import "vue-tel-input/vue-tel-input.css";
import { VueTelInput } from "vue-tel-input";
const AddForm = ref<any>();
const phoneOptions = senderPhone;
const emit = defineEmits(['close'])
const appToast = useAppToast()
const phoneinput = ref();
const lastCode = ref();
const getTemplateREQ = await useMarketing().getTemplates();
await getTemplateREQ.fetchREQ();
const templates = computed(() => {
  // return ["temp1", "temp2", "temp3"];
  return getTemplateREQ.data.value;
});
const state = reactive<WhatsappMessageCreateI>({
  templateName: "",
  phonesNumbers: [],
  senderPhone: "Qydha",
});
const schema = object({
  templateName: string().required("برجاء اختيار اسم التيمبلت"),
  phonesNumbers: array()
    .of(string().required())
    .min(1, "برجاء ادخال رقم هاتف واحد علي الاقل"),
  senderPhone: string().required(),
});
const AddphoneNumber = () => {
  console.log(phoneinput.value)
  if (phoneinput.value.length < 7) {
    AddForm.value?.setErrors([
      { message: "phone error ", name: "phonesNumbers" },
    ]);
  } else {
    const phoneSelected = state.phonesNumbers.find(
      (t) => t == phoneinput.value
    );
    if (!phoneSelected) {
      state.phonesNumbers.push(phoneinput.value);
    }

    phoneinput.value ="";
  }
};
const phoneChanged = (event: { dialCode: string }) => {
  console.log(event.dialCode);
  lastCode.value = event.dialCode;
};
const AddREQ = useMarketing().addWhatsAppMessage()

const onSubmit = async () => {
  await AddREQ.fetchREQ(state)
  if (AddREQ.status.value == "success") {
    appToast.success("تم إرسال الرسالة بنجاح")
    emit('close')
  }
  if (AddREQ.status.value == "error") {
    appToast.fromError(AddREQ.error.value, "تعذر إرسال الرسالة")
  }
}
</script>

<style></style>
