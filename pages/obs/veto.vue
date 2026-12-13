<template>
  <div class="veto-obs-page">
    <VetoObsTicker :design="design" :items="scoredItems" />
  </div>
</template>

<script lang="ts" setup>
import VetoObsTicker from "~/features/veto/components/VetoObsTicker.vue";

definePageMeta({
  layout: "custom",
  public: true,
});

const { design, startListening: listenObsSettings } = useVetoObsSettings();
const { scoredItems, startPolling } = useVetoEntries();

useHead({
  title: () => `${design.value.title} | OBS`,
});

function applyObsChrome(active: boolean) {
  if (!import.meta.client) return;
  document.documentElement.classList.toggle("veto-obs-html", active);
  document.body.classList.toggle("veto-obs-body", active);
}

onMounted(() => applyObsChrome(true));
onBeforeUnmount(() => applyObsChrome(false));

startPolling();
listenObsSettings();
</script>

<style>
html.veto-obs-html,
html.veto-obs-html body.veto-obs-body {
  margin: 0 !important;
  padding: 0 !important;
  overflow: hidden !important;
  background: transparent !important;
  background-color: transparent !important;
  width: 100% !important;
  height: 100% !important;
}

html.veto-obs-html #__nuxt,
html.veto-obs-html #__nuxt > div,
html.veto-obs-html [data-vaul-drawer-wrapper],
html.veto-obs-html main,
html.veto-obs-html .veto-obs-page {
  background: transparent !important;
  background-color: transparent !important;
  width: 100% !important;
  height: 100% !important;
  min-height: 100% !important;
  margin: 0 !important;
  padding: 0 !important;
  overflow: hidden !important;
}

html.veto-obs-html .bg-default,
html.veto-obs-html .bg-elevated,
html.veto-obs-html .bg-muted,
html.veto-obs-html .bg-gray-50,
html.veto-obs-html .dark\:bg-gray-900 {
  background: transparent !important;
  background-color: transparent !important;
}

.veto-obs-page {
  position: fixed;
  inset: 0;
  width: 100vw;
  height: 100vh;
  pointer-events: none;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  z-index: 50;
}
</style>
