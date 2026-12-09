<template>
  <AppFormModal
    :title="serviceAccount.name"
    :description="serviceAccount.description"
    submit-label="نسخ التوكن"
    submit-icon="i-heroicons-clipboard-document"
    submit-color="success"
    :cancel-label="APP_LABELS.close"
    :disabled="!token"
    @submit="copyToken"
    @close="emit('close')"
  >
    <template #body>
      <div class="flex flex-wrap">
        <UBadge
          v-for="permission of serviceAccount.permissions"
          :key="permission"
          color="neutral"
          class="m-1"
        >
          {{ permission }}
        </UBadge>
      </div>
    </template>
  </AppFormModal>
</template>

<script lang="ts" setup>
import type { IServiceAccount } from '~/models/serviceAccount';
const emit = defineEmits(['close'])
const appToast = useAppToast()
const props = defineProps<{ serviceAccount: IServiceAccount }>()
const getTokenREQ = await useServiceAccount().getAccountToken()
await getTokenREQ.fetchREQ(props.serviceAccount.id)
const token = computed(() => getTokenREQ.data.value?.token ?? null)
const copyToken = async () => {
  try {
    await navigator.clipboard.writeText(token.value ?? '');
    appToast.success('تم نسخ التوكن بنجاح')
  } catch {
    appToast.error('تعذّر نسخ التوكن')
  }
}
</script>
