<template>
  <AppFormModal
    title="إضافة طاولة جديدة"
    description="أدخل معلومات الطاولة الجديدة"
    :submit-label="APP_LABELS.add"
    :submit-icon="APP_ICONS.add"
    :loading="AddREQ.status.value === 'pending'"
    @submit="AddTableForm?.submit()"
    @close="emit('close')"
  >
    <template #body>
      <UForm 
        :state="state" 
        :schema="schema" 
        ref="AddTableForm" 
        @submit="onSubmit" 
        class="space-y-4"
      >
        <UFormField name="name" label="اسم الطاولة">
          <UInput 
            v-model="state.name" 
            placeholder="أدخل اسم الطاولة"
            trailing-icon="i-heroicons-table-cells"
            :disabled="AddREQ.status.value === 'pending'"
          />
        </UFormField>

        <UAlert
          v-if="AddREQ.error.value"
          color="error"
          variant="soft"
          icon="i-heroicons-exclamation-triangle"
          :description="toErrorMessage(AddREQ.error.value, 'حدث خطأ أثناء إضافة الطاولة')"
        />
      </UForm>
    </template>
  </AppFormModal>
</template>

<script lang="ts" setup>
import type { ITableCreate } from '~/features/tournament/models/Table';
import { object, string } from 'yup'
import { useTournamentTable } from '~/features/tournament/tables/composables/tournamentTable';

const props = defineProps<{
  tourId: string
  placeId: string
}>()

const emit = defineEmits(['close'])
const appToast = useAppToast()

const AddTableForm = ref<{ submit: () => void }>()

const state = reactive<ITableCreate>({
  name: '',
})

const schema = object({
  name: string().required('اسم الطاولة مطلوب').min(1, 'اسم الطاولة مطلوب'),
})

const AddREQ = useTournamentTable().addTable()

const onSubmit = async () => {
  if (!props.tourId || !props.placeId) {
    appToast.error('خطأ', 'معرف البطولة أو المكان غير متوفر')
    return
  }
  
  await AddREQ.fetchREQ(props.tourId, props.placeId, { name: state.name })
  
  if (AddREQ.status.value === "success") {
    appToast.success('تمت الإضافة بنجاح', `تم إضافة الطاولة "${state.name}" بنجاح`)
    state.name = ""
    emit('close')
  } else if (AddREQ.status.value === "error") {
    appToast.error('خطأ في الإضافة', toErrorMessage(AddREQ.error.value, 'حدث خطأ أثناء إضافة الطاولة'))
  }
}
</script>
