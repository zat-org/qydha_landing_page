<template>
  <AppFormModal
    v-model:open="open"
    title="تعبئة مكان"
    submit-label="موافقة أولية"
    :loading="loading"
    :disabled="!canConfirm"
    @submit="onConfirm"
  >
    <template #body>
      <div dir="rtl" class="space-y-4">
        <p class="text-xs text-gray-500 dark:text-gray-400">
          الأقل بطولات أولاً
        </p>
        <UFormField label="العدد" required>
          <UInput
            v-model.number="randomCount"
            dir="ltr"
            type="number"
            :min="1"
            class="w-full"
            placeholder="8"
          />
        </UFormField>
        <UFormField label="المكان" required>
          <USelect
            v-model="targetPlaceId"
            :items="placeOptions"
            value-key="value"
            label-key="label"
            placeholder="اختر المكان"
            class="w-full"
          />
        </UFormField>
      </div>
    </template>
  </AppFormModal>
</template>

<script lang="ts" setup>
import type { GetTournamentPlace } from "~/features/tournament/models/place";
import {
  getJoinRequestTargetPlaces,
  placeOptionLabel,
} from "~/features/tournament/join-request/composables/joinRequestPlaces.utils";

const props = defineProps<{
  places: GetTournamentPlace[];
  loading?: boolean;
}>();

const emit = defineEmits<{ confirm: [count: number, placeId: string] }>();

const open = defineModel<boolean>("open", { default: false });

const targetPlaceId = ref<string | null>(null);
const randomCount = ref(1);

const placeOptions = computed(() =>
  getJoinRequestTargetPlaces(props.places).map((p) => ({
    label: placeOptionLabel(p),
    value: p.id,
  })),
);

const canConfirm = computed(
  () => !!targetPlaceId.value && randomCount.value > 0,
);

watch(open, (isOpen) => {
  if (isOpen) {
    randomCount.value = 1;
    if (!targetPlaceId.value && placeOptions.value[0]) {
      targetPlaceId.value = placeOptions.value[0].value;
    }
  }
});

function onConfirm() {
  if (!targetPlaceId.value || randomCount.value < 1) return;
  emit("confirm", randomCount.value, targetPlaceId.value);
}
</script>
