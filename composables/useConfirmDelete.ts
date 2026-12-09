import type { AppConfirmOptions } from "./useAppConfirm";

export type ConfirmDeleteOptions = AppConfirmOptions & {
  /** Runs the delete request and resolves to `true` on success. */
  action: () => Promise<boolean>;
  successTitle?: string;
  errorTitle?: string;
  errorDescription?: () => string | undefined;
  onSuccess?: () => unknown;
};

export function useConfirmDelete() {
  const { confirm } = useAppConfirm();
  const appToast = useAppToast();

  async function confirmDelete(options: ConfirmDeleteOptions): Promise<boolean> {
    const {
      action,
      successTitle = APP_LABELS.deleted,
      errorTitle = APP_LABELS.deleteError,
      errorDescription,
      onSuccess,
      ...confirmOptions
    } = options;

    const confirmed = await confirm({
      message: APP_LABELS.deleteConfirm,
      confirmLabel: APP_LABELS.delete,
      confirmIcon: APP_ICONS.delete,
      confirmColor: "error",
      ...confirmOptions,
    });
    if (!confirmed) return false;

    const ok = await action();
    if (ok) {
      appToast.success(successTitle);
      await onSuccess?.();
    } else {
      appToast.error(errorTitle, errorDescription?.());
    }
    return ok;
  }

  return { confirmDelete };
}
