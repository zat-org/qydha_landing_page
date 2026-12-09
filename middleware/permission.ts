import { useMyAuthStore } from "~/store/Auth";

export default defineNuxtRouteMiddleware((to) => {
  const authStore = useMyAuthStore();

  if (!authStore.logedin) {
    return navigateTo("/login");
  }

  const required = to.meta.permissions;
  if (!required?.length || authStore.can(required)) return;

  const home = authStore.defaultHomePath;
  return navigateTo(home === to.path ? "/unauthorized" : home);
});
