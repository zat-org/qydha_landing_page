<template>
  <header class="l-header" :class="{ 'is-scrolled': scrolled }">
    <div class="l-header-bar">
      <div class="flex items-center">
        <ClientOnly>
          <UButton
            v-if="logedin"
            size="lg"
            variant="ghost"
            icon="i-heroicons-bars-3"
            color="neutral"
            aria-label="فتح القائمة"
            @click="openNav"
          />
        </ClientOnly>
      </div>

      <NuxtLink to="/" class="l-header-logo" aria-label="قيدها - الرئيسية">
        <img
          src="@/assets/images/qydha-logo.svg"
          width="72"
          height="55"
          alt="قيدها"
        />
      </NuxtLink>

      <div class="flex items-center justify-end gap-1">
        <ColorModeToggle />

        <UButton
          v-if="!logedin"
          variant="ghost"
          color="neutral"
          icon="i-heroicons-user"
          to="/login"
          size="lg"
          aria-label="تسجيل الدخول"
          @click="navigateTo('/login')"
        />

        <UButton
          v-else
          variant="ghost"
          color="neutral"
          icon="i-heroicons-arrow-right-on-rectangle"
          size="lg"
          aria-label="تسجيل الخروج"
          @click="onLogOut()"
        />
      </div>
    </div>
  </header>
</template>

<script setup lang="ts">
import { defineAsyncComponent } from "vue";
import { useMyAuthStore } from "~/store/Auth";
import { clearAppQueries } from "~/composables/query/queryClient";

const SideBar = defineAsyncComponent(() => import("./SideBar.vue"));

const userStore = useMyAuthStore();
const { user } = storeToRefs(userStore);
const logedin = computed(() => {
  return userStore.logedin;
});

const onLogOut = () => {
  user.value = null;
  clearAppQueries();
  return navigateTo("/");
};

const overlay = useOverlay();
const openNav = () => {
  overlay.create(SideBar).open();
};

const scrolled = ref(false);
const onScroll = () => {
  scrolled.value = window.scrollY > 16;
};
onMounted(() => {
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });
});
onBeforeUnmount(() => window.removeEventListener("scroll", onScroll));
</script>

<style scoped>
.l-header {
  position: fixed;
  inset-block-start: 0;
  inset-inline: 0;
  z-index: 50;
  padding: 0.75rem clamp(0.75rem, 2vw, 1.5rem) 0;
  pointer-events: none;
}

.l-header-bar {
  --glass: rgb(255 255 255 / 0.55);
  --glass-strong: rgb(255 255 255 / 0.78);
  --glass-edge: rgb(29 33 69 / 0.1);
  --glass-shine: rgb(255 255 255 / 0.8);

  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  max-width: 76rem;
  height: 4rem;
  margin-inline: auto;
  padding-inline: 0.75rem;
  border-radius: 1.25rem;
  border: 1px solid var(--glass-edge);
  background: var(--l-surface);
  box-shadow:
    inset 0 1px 0 var(--glass-shine),
    0 10px 30px -18px rgb(10 10 30 / 0.45);
  pointer-events: auto;
  transition:
    background-color 250ms ease,
    box-shadow 250ms ease;
}

.dark .l-header-bar {
  --glass: rgb(29 33 69 / 0.45);
  --glass-strong: rgb(22 24 51 / 0.75);
  --glass-edge: rgb(255 255 255 / 0.12);
  --glass-shine: rgb(255 255 255 / 0.1);
}

@supports (backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px)) {
  .l-header-bar {
    background: var(--glass);
    -webkit-backdrop-filter: blur(18px) saturate(160%);
    backdrop-filter: blur(18px) saturate(160%);
  }

  .is-scrolled .l-header-bar {
    background: var(--glass-strong);
    box-shadow:
      inset 0 1px 0 var(--glass-shine),
      0 14px 36px -16px rgb(10 10 30 / 0.55);
  }
}

@media (prefers-reduced-transparency: reduce) {
  .l-header-bar,
  .is-scrolled .l-header-bar {
    background: var(--l-surface);
    -webkit-backdrop-filter: none;
    backdrop-filter: none;
  }
}

.l-header-logo img {
  width: 4.25rem;
  height: auto;
}

.l-header-bar :deep(button),
.l-header-bar :deep(a[data-slot="base"]) {
  min-width: 2.75rem;
  min-height: 2.75rem;
  justify-content: center;
  border-radius: 0.85rem;
  color: var(--l-ink);
}

.l-header-bar :deep(button:hover),
.l-header-bar :deep(a[data-slot="base"]:hover) {
  background: color-mix(in oklch, var(--l-amber) 20%, transparent);
}
</style>
