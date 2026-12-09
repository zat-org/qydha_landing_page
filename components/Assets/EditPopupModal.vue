<template>
  <AppFormModal
    title="تعديل الاشعار"
    description="تعديل الاشعار"
    :loading="updatePopUpREQ.status.value == 'pending' || updateImageREQ.status.value == 'pending'"
    @submit="onSubmitFoms"
    @close="emit('close')"
  >
    <template #body>
      <UFieldGroup>
        <UButton v-for="item in tabItems" :key="item.id" :label="item.label" :value="item.id" :color="tabindex == item.id ? 'primary' : 'neutral'" @click="onChangeindex(item.id)" />
      </UFieldGroup>
        <template v-if="tabindex == 0">
          <UForm ref="poupForm" :state="state" :schema="schema" class="flex flex-col gap-2" @submit="onSubmit">
            <UFormField label="الظهور في قيدها" name=" show ">
              <USwitch v-model="state.show" color="primary"></USwitch>
            </UFormField>

            <UFormField label="النوع" name="actionType">
              <USelect v-model="state.actionType" :items="notificationActionsArray as any" />
            </UFormField>

            <UFormField
v-if="
              state.actionType != AssetPopUpActionType.PopUpWithNoAction &&
              state.actionType
            " label="التارجيت" name="actionPath">
              <UInput v-if="state.actionType == AssetPopUpActionType.PopUpWithGoToURL" v-model="state.actionPath" />
              <USelect
v-if="
                  state.actionType ==
                  AssetPopUpActionType.PopUpWithGoToScreen ||
                  state.actionType == AssetPopUpActionType.PopUpWithGoToTab
                " v-model="state.actionPath" class="w-full" :items="state.actionType == AssetPopUpActionType.PopUpWithGoToScreen
                  ? screenOptions
                  : tabOptions
                " />
            </UFormField>
          </UForm>
        </template>
        <template v-if="tabindex == 1">
          <UForm ref="imageForm" :state="imageState" :schema="imageSchema" @submit="onSubmitImage">
            <div class="flex justify-between items-center">
              <UFormField label="الصورة" name="image">
                <UInput v-model="imageState.image" type="file" accept=".jpg , .png , .jpeg " @change="onChange($event)">
                </UInput>
              </UFormField>

              <img v-if="imageUrl" :src="imageUrl" class="w-50 h-50" alt="selected image for  new popup" />
            </div>
          </UForm>
        </template>
    </template>
  </AppFormModal>
</template>

<script lang="ts" setup>
import { string, object, boolean } from "yup";
import {
  AssetPopUpActionType,
  type IAssetPopUpUpdate,
} from "~/models/assetPopup";
const tabindex = ref(0);
const onChangeindex = (index: number) => {
  tabindex.value = index;
};
const tabItems = [
  { id: 0, label: "البيانات", slot: "data" },
  { id: 1, label: "الصورة", slot: "image" },
];
const poupForm = ref<HTMLFormElement>();
const appToast = useAppToast();
const emit = defineEmits(['close'])

const updatePopUpREQ = await useAssets().updatePopupData();
const getPopUp = await useAssets().getPopup();
const popupData = computed(() => {
  return getPopUp.data.value!;
});

const state = reactive<IAssetPopUpUpdate>({
  show: popupData.value?.show,
  actionPath: popupData.value?.actionPath,
  actionType: popupData.value?.actionType,
});
const schema = object({
  actionPath: string(),
  actionType: string().required(),
  show: boolean().required(),
});

// handel imageg input
const imageForm = ref<HTMLFormElement>();
const file = ref<File>();
const imageUrl = ref<string>();
const imageSchema = object({
  image: string(),
});
const imageState = reactive({
  image: "",
});
const onChange = (files: Event) => {
  const _files = (files.target as HTMLInputElement).files;
  if (_files) {
    const _file = _files.item(0);
    imageUrl.value = "";
    if (_file) {
      file.value = _file;
      const reader = new FileReader();
      reader.onload = (e) => {
        imageUrl.value = e.target?.result as string;
      };
      reader.readAsDataURL(_file);
    }
  }
};
const updateImageREQ = await useAssets().updatePopUpImage();
const onSubmitImage = async () => {
  await updateImageREQ.fetchREQ(file.value!);
  if (updateImageREQ.status.value == "success") {
    appToast.success("تم تحديث الصورة");
  } else if (updateImageREQ.status.value == "error") {
    appToast.fromError(updateImageREQ.error.value);
  }
};

// screen name options
const screenOptions = [
  { label: "البلوت", value: "/baloot-game" },
  { label: "الهند", value: "/hand-game" },
  { label: "  الاعدادات الفرق", value: "/team-settings" },
  { label: "تعديل البرفيل", value: "/edit-profile" },
  { label: "الاعدادات", value: "/app-settings" },
  { label: "مسح المستخدم", value: "/delete-user" },
  { label: "تغيير كلمة المرور", value: "/change-password" },
  { label: "عنا", value: "/about-us" },
  { label: "قوانين الخصوصية", value: "/privacy-policy" },
];
// tab names options
const tabOptions = [
  { label: "الصفحة الشخصية", value: "profile" },
  { label: "المتجر", value: "store" },
  { label: "الاحصائيات", value: "statistics" },
  { label: "الكتاب", value: "books" },
  { label: " الرئيسية", value: "home" },
];

// handel notification action type data
const notificationActionsArray = Object.values(AssetPopUpActionType).map(
  (action) => {
    if (action == "NoAction") {
      return {
        value: action,
        label: "اشعار فقط",
      };
    } else if (action == "GoToURL") {
      return {
        value: action,
        label: "التوجه للينك معين",
      };
    } else if (action == "GoToScreen") {
      return {
        value: action,
        label: "التوجة لشاشة في التطبيق",
      };
    } else if (action == "GoToTab") {
      return {
        value: action,
        label: "التوجة لواجهة  في التطبيق",
      };
    }
  }
);

watch(
  () => state.actionType,
  (newValue) => {
    if (newValue == AssetPopUpActionType.PopUpWithNoAction) {
      schema.fields.actionPath = string();
      state.actionPath = "_";
    } else if (newValue == AssetPopUpActionType.PopUpWithGoToURL) {
      schema.fields.actionPath = string().url().required();
    } else {
      schema.fields.actionPath = string().required();
    }
  },
  { immediate: true }
);

// handel sent req on form submit

const onSubmit = async () => {
  await updatePopUpREQ.fetchREQ(state);
  if (updatePopUpREQ.status.value == "success") {
    appToast.success();
    emit('close')
  } else if (updatePopUpREQ.status.value == "error") {
    appToast.fromError(updatePopUpREQ.error.value);
  }
};

const onSubmitFoms = () => {
  if (tabindex.value == 0) {
    poupForm.value?.submit();
  } else if (tabindex.value == 1) {
    imageForm.value?.submit();
  }
};
</script>

<style></style>
