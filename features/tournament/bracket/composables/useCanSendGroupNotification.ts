export function useCanSendGroupNotification() {
  const { can } = usePermissions();

  const canSend = computed(() => can(PERMISSIONS.groups.notify));

  return { canSend };
}
