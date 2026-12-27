<template>
  <div
    dir="rtl"
    lang="ar"
    :class="[
      'flex flex-col min-h-screen h-full w-full',
      'transition-colors duration-300 ease-in-out',
      'bg-gray-50 dark:bg-gray-900',
      'text-gray-900 dark:text-gray-100'
    ]"
  >
  <NuxtLoadingIndicator color="#f59e0b" :height="3" />
  <UApp :locale="ar">
    <div  class="w-full h-full flex flex-col flex-1" data-vaul-drawer-wrapper>
      <NuxtLayout >
        <NuxtPage  />
      </NuxtLayout>
    </div>
    <ClientOnly>
      <VueQueryDevtools v-if="showDevtools" />
    </ClientOnly>
    </UApp>
  </div>
</template>

<script setup lang="ts">
import { ar } from "@nuxt/ui/locale";

const showDevtools = import.meta.dev;
const VueQueryDevtools = showDevtools
  ? defineAsyncComponent(() =>
      import("@tanstack/vue-query-devtools").then((m) => m.VueQueryDevtools),
    )
  : null;
</script>

<style>
</style>
