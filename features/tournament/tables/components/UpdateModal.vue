<template>
  <AppFormModal
    title="تعديل طاولة"
    :description="`تعديل معلومات الطاولة: ${props.table.name}`"
    submit-label="حفظ التغييرات"
    :loading="UpdateREQ.status.value === 'pending'"
    @submit="UpdateTableForm?.submit()"
    @close="emit('close')"
  >
    <template #body>
      <UForm 
        :state="state" 
        :schema="schema" 
        ref="UpdateTableForm" 
        @submit="onSubmit" 
        class="space-y-4"
      >
        <UFormField name="name" label="اسم الطاولة">
          <UInput 
            v-model="state.name" 
            placeholder="أدخل اسم الطاولة"
            trailing-icon="i-heroicons-table-cells"
            :disabled="UpdateREQ.status.value === 'pending'"
          />
        </UFormField>

        <UAlert
          v-if="UpdateREQ.error.value"
          color="error"
          variant="soft"
          icon="i-heroicons-exclamation-triangle"
          :description="toErrorMessage(UpdateREQ.error.value, 'حدث خطأ أثناء تحديث الطاولة')"
        />
      </UForm>
    </template>
  </AppFormModal>
</template>

<script lang="ts" setup>
import type { ITable, ITableCreate } from '~/features/tournament/models/Table';
import { object, string } from 'yup'
import { useTournamentTable } from '~/features/tournament/tables/composables/tournamentTable';

const props = defineProps<{ table: ITable }>()
const emit = defineEmits(['close'])
const appToast = useAppToast()
const route = useRoute()
const tour_id = route.params.id.toString()

const UpdateTableForm = ref<{ submit: () => void }>()

const state = reactive<ITableCreate>({
  name: props.table.name,
})

const schema = object({
  name: string().required('اسم الطاولة مطلوب').min(1, 'اسم الطاولة مطلوب'),
})

const UpdateREQ = useTournamentTable().updateTable()

const onSubmit = async () => {
  await UpdateREQ.fetchREQ(tour_id, props.table.placeId, props.table.id, state)
  
  if (UpdateREQ.status.value === "success") {
    appToast.success('تم التحديث بنجاح', `تم تحديث الطاولة "${state.name}" بنجاح`)
    emit('close')
  } else if (UpdateREQ.status.value === "error") {
    appToast.error('خطأ في التحديث', toErrorMessage(UpdateREQ.error.value, 'حدث خطأ أثناء تحديث الطاولة'))
  }
}
</script>
