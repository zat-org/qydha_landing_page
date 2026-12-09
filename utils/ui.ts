export const APP_ICONS = {
  back: "i-heroicons-arrow-right",
  add: "i-heroicons-plus-circle",
  edit: "i-heroicons-pencil-square",
  delete: "i-heroicons-trash",
  settings: "i-heroicons-cog-6-tooth",
  info: "i-heroicons-information-circle",
  search: "i-heroicons-magnifying-glass",
  loading: "i-heroicons-arrow-path",
  error: "i-heroicons-exclamation-triangle",
  empty: "i-heroicons-inbox",
  success: "i-heroicons-check-circle",
  confirm: "i-heroicons-question-mark-circle",
} as const;

export const APP_LABELS = {
  back: "عودة",
  add: "إضافة",
  edit: "تعديل",
  delete: "حذف",
  save: "حفظ",
  confirm: "تأكيد",
  cancel: "إلغاء",
  close: "إغلاق",
  retry: "إعادة المحاولة",
  search: "بحث",
  loading: "جاري التحميل",
  loadError: "حدث خطأ أثناء تحميل البيانات",
  empty: "لا توجد بيانات",
  confirmTitle: "تأكيد العملية",
  confirmMessage: "هل أنت متأكد من أنك تريد إتمام العملية؟",
  deleteConfirm: "هل أنت متأكد من الحذف؟",
  deleted: "تم الحذف بنجاح",
  deleteError: "خطأ في الحذف",
  saved: "تم الحفظ بنجاح",
  genericError: "حدث خطأ ما",
  actions: "الإجراءات",
} as const;

export type AppColor =
  | "primary"
  | "secondary"
  | "success"
  | "info"
  | "warning"
  | "error"
  | "neutral";

export type AppStatusMeta = {
  label: string;
  color?: AppColor;
  icon?: string;
};

export type AppIconKey = keyof typeof APP_ICONS;
export type AppLabelKey = keyof typeof APP_LABELS;
