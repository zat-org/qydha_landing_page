import AppConfirmModal from "~/components/App/AppConfirmModal.vue";
import type { AppColor } from "~/utils/ui";

export type AppConfirmOptions = {
  title?: string;
  message?: string;
  description?: string;
  warningTitle?: string;
  warningDescription?: string;
  confirmLabel?: string;
  confirmIcon?: string;
  confirmColor?: AppColor;
  cancelLabel?: string;
};

export function useAppConfirm() {
  const overlay = useOverlay();
  const modal = overlay.create(AppConfirmModal);

  async function confirm(options: AppConfirmOptions | string): Promise<boolean> {
    const props = typeof options === "string" ? { message: options } : options;
    const instance = modal.open(props);
    return Boolean(await instance.result);
  }

  return { confirm };
}
