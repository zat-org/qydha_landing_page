<template>
  <AppFormModal
    title="تعديل صلاحيات مدير"
    :description="moderator.user.username"
    :loading="updateModeratorREQ.status.value === 'pending'"
    @submit="moderatorForm?.submit()"
    @close="emit('close')"
  >
    <template #body>
      <UForm
        :state="state"
        :schema="schema"
        ref="moderatorForm"
        class="space-y-4"
        @submit="onSubmit"
      >
        <UFormField name="permissions" label="الصلاحيات">
          <USelectMenu
            v-model="state.permissions"
            :items="permissionItems"
            multiple
            class="w-full"
            placeholder="اختر صلاحية واحدة على الأقل"
          />
        </UFormField>
      </UForm>
    </template>
  </AppFormModal>
</template>

<script lang="ts" setup>
import { array, object, string } from "yup";
import type {
  IModerator,
  IModeratorUpdate,
} from "~/features/tournament/models/tournamentModeratorr";
import { useTournamentModerator } from "~/features/tournament/moderators/composables/tournamentModerator";

const props = defineProps<{ moderator: IModerator }>();

const emit = defineEmits(["close"]);
const route = useRoute();
const appToast = useAppToast();
const tour_id = route.params.id.toString();

const permissionGetREQ = await useTournamentModerator().getModeratorpermissions();

const permissionItems = computed(
  () => permissionGetREQ.data.value?.permissions ?? [],
);

const moderatorForm = ref();
const state = reactive<IModeratorUpdate>({
  permissions: [...props.moderator.permissions],
});

const schema = object({
  permissions: array()
    .of(string())
    .min(1, "برجاء اختيار صلاحية واحدة علي الاقل"),
});

const updateModeratorREQ = await useTournamentModerator().updateModerator();

async function onSubmit() {
  await updateModeratorREQ.fetchREQ(
    tour_id,
    props.moderator.user.id,
    state,
  );
  if (updateModeratorREQ.status.value == "success") {
    appToast.success("تم تحديث صلاحيات المدير");
    emit("close");
  }
}
</script>
