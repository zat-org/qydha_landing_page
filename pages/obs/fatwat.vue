<template>
  <div class="fatwat-obs-page">
    <FatwatObsTicker :design="design" :items="scoredItems" />
  </div>
</template>

<script lang="ts" setup>
import FatwatObsTicker from "~/features/fatwat/components/FatwatObsTicker.vue";

definePageMeta({
  layout: "custom",
  public: true,
});

const { design, refresh: refreshSettings } = useFatwatObsSettings();
const { scoredItems, startPolling } = useFatwatEntries();

useHead({
  title: () => `${design.value.title} | OBS`,
});

function applyObsChrome(active: boolean) {
  if (!import.meta.client) return;
  document.documentElement.classList.toggle("fatwat-obs-html", active);
  document.body.classList.toggle("fatwat-obs-body", active);
}

onMounted(() => {
  applyObsChrome(true);
  void refreshSettings({ silent: true }).catch(() => {});
});

onBeforeUnmount(() => applyObsChrome(false));

startPolling(2500);

if (import.meta.client) {
  const settingsTimer = setInterval(() => {
    void refreshSettings({ silent: true }).catch(() => {});
  }, 4000);
  onScopeDispose(() => clearInterval(settingsTimer));
}
</script>

<style>
html.fatwat-obs-html,
html.fatwat-obs-html body.fatwat-obs-body,
html.fatwat-obs-html #__nuxt,
html.fatwat-obs-html #__nuxt > div,
html.fatwat-obs-html [data-vaul-drawer-wrapper],
html.fatwat-obs-html main,
html.fatwat-obs-html .fatwat-obs-page {
  background: transparent !important;
  background-color: transparent !important;
}

html.fatwat-obs-html,
html.fatwat-obs-html body.fatwat-obs-body {
  margin: 0;
  min-height: 100%;
  overflow: hidden;
}

html.fatwat-obs-html .bg-default,
html.fatwat-obs-html .bg-elevated,
html.fatwat-obs-html .bg-muted {
  background: transparent !important;
  background-color: transparent !important;
}

.fatwat-obs-page {
  position: fixed;
  inset: auto 0 0 0;
  width: 100%;
  pointer-events: none;
}
</style>
