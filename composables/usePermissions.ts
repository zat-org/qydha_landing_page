import { useMyAuthStore } from "~/store/Auth";

type CanOptions = { tournamentId?: string };

export const usePermissions = () => {
  const authStore = useMyAuthStore();

  const can = (required: Permission | readonly Permission[], options?: CanOptions) =>
    authStore.can(required, options);

  const canAll = (required: readonly Permission[], options?: CanOptions) =>
    required.every((p) => authStore.can(p, options));

  const cannot = (required: Permission | readonly Permission[], options?: CanOptions) =>
    !authStore.can(required, options);

  return { can, canAll, cannot };
};
