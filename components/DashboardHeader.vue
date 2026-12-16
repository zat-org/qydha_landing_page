<template>
  <header
    class="sticky top-0 z-50 border-b border-amber-500/30 p-4 h-16 flex flex-row justify-between items-center bg-white/80 dark:bg-gray-900/90 backdrop-blur-sm transition-colors duration-300"
  >
    <UButton
      v-if="authstore.logedin"
      color="neutral"
      variant="ghost"
      icon="i-heroicons-bars-3"
      class="mr-2 block lg:hidden relative hover:bg-amber-50 dark:hover:bg-amber-500/20 transition-colors duration-200"
      @click="openNav"
    />

    <UNavigationMenu
      dir="rtl"
      :items="reversedLinks"
      class="hidden lg:flex"
      content-orientation="vertical"
      :ui="{
        root: 'justify-start',
        viewportWrapper: 'justify-start',
        viewport:
          'w-(--reka-navigation-menu-viewport-width)! left-(--reka-navigation-menu-viewport-left)! rtl:left-auto! rtl:right-[calc(100%-var(--reka-navigation-menu-viewport-left)-var(--reka-navigation-menu-viewport-width))]!',
        content: 'static! w-max! max-h-[70vh]',
        childList: 'grid w-max min-w-44 p-2',
      }"
    />

    <div class="flex items-center gap-2">
      <div
        v-if="authstore.logedin"
        class="flex items-center gap-2 min-w-0 max-w-[min(100vw-10rem,22rem)]"
      >
        <div
          v-if="displayName || showRoles"
          class="flex flex-col items-end min-w-0 text-end"
        >
          <span
            v-if="displayName"
            class="truncate text-sm font-medium text-gray-800 dark:text-gray-100"
          >
            {{ displayName }}
          </span>
          <span
            v-if="showRoles"
            class="truncate text-xs text-gray-500 dark:text-gray-400"
          >
            {{ rolesText }}
          </span>
        </div>

        <UDropdownMenu
          :items="items"
          :popper="{ placement: 'bottom-start' }"
        >
          <UButton
            color="neutral"
            variant="ghost"
            icon="i-heroicons-user"
            class="hover:bg-amber-50 dark:hover:bg-amber-500/20 transition-colors duration-200 shrink-0"
          />
        </UDropdownMenu>
      </div>

      <ColorModeToggle
        class="hover:bg-amber-50 dark:hover:bg-amber-500/20 transition-colors duration-200"
      />
    </div>
  </header>
</template>

<script setup lang="ts">
import { useMyAuthStore } from "~/store/Auth";
import { clearAppQueries } from "~/composables/query/queryClient";
import { useUserPlayersApi } from "~/features/user/players/composables/useUserPlayersApi";
import SideBar from "./SideBar.vue";

const userStore = useMyAuthStore();
const { user, roles } = storeToRefs(userStore);
const authstore = useMyAuthStore();
const userApi = useUsers();

const { reversedLinks } = useNavLinks();

const meReq = useUserPlayersApi().getMe({
  enabled: computed(() => authstore.logedin),
});

watch(
  () => meReq.data.value?.user,
  (meUser) => {
    if (!meUser || !user.value?.user) return;
    if (meUser.username) user.value.user.username = meUser.username;
    if (meUser.name != null) user.value.user.name = meUser.name;
    if (meUser.id) user.value.user.id = meUser.id;
  },
  { immediate: true },
);

const displayName = computed(() => {
  const meUser = meReq.data.value?.user;
  return (
    meUser?.username ||
    meUser?.name ||
    user.value?.user?.username ||
    user.value?.user?.name ||
    ""
  );
});

const userRoles = computed(() => roles.value ?? []);
const showRoles = computed(() => userRoles.value.length > 1);
const rolesText = computed(() =>
  userRoles.value
    .map((role) => userApi.getUserRoleLabel(role) || role)
    .join(" · "),
);

const onLogOut = () => {
  user.value = null;
  clearAppQueries();
  return navigateTo("/");
};

const overlay = useOverlay();
const sideBar = overlay.create(SideBar);
const openNav = () => {
  sideBar.open();
};

const items: any = [
  [{ label: "الملف الشخصي", to: "/me", icon: "mdi:user" }],
  [{ label: " حذف المستخدم ", to: "/user/delete", icon: "mdi:delete" }],
  [
    {
      label: "تسجيل الخروج",
      icon: "mdi:logout",
      onSelect(...args: any) {
        onLogOut();
      },
    },
  ],
];
</script>

<style scoped>
/* Component specific styles */
</style>
