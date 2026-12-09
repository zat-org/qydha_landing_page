type ErrorLike = {
  message?: string;
  data?: { message?: string; traceId?: string } | null;
} | null | undefined;

export function toErrorMessage(err: unknown, fallback: string = APP_LABELS.genericError): string {
  const e = err as ErrorLike;
  const message = e?.data?.message || e?.message || fallback;
  const traceId = e?.data?.traceId;
  return traceId ? `${message} (traceId: ${traceId})` : message;
}

export function useAppToast() {
  const toast = useToast();

  function success(title: string = APP_LABELS.saved, description?: string) {
    toast.add({ title, description, color: "success", icon: APP_ICONS.success });
  }

  function error(title: string = APP_LABELS.genericError, description?: string) {
    toast.add({ title, description, color: "error", icon: APP_ICONS.error });
  }

  function warning(title: string, description?: string) {
    toast.add({ title, description, color: "warning", icon: APP_ICONS.error });
  }

  function info(title: string, description?: string) {
    toast.add({ title, description, color: "info", icon: APP_ICONS.info });
  }

  function fromError(err: unknown, title: string = APP_LABELS.genericError) {
    error(title, toErrorMessage(err));
  }

  return { success, error, warning, info, fromError, toast };
}
