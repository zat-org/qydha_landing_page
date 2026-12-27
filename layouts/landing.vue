<template>
  <div class="landing flex flex-col flex-1 min-h-svh">
    <a href="#main" class="landing-skip">تخطَّ إلى المحتوى</a>
    <Header />
    <slot />
    <Footer />
  </div>
</template>

<script lang="ts" setup>
import "~/assets/css/landing.css";

useHead({
  htmlAttrs: { class: "landing-scroll" },
});
</script>

<style scoped>
.landing-skip {
  position: fixed;
  inset-block-start: 0.5rem;
  inset-inline-start: 0.5rem;
  z-index: 60;
  padding: 0.5rem 1rem;
  border-radius: 0.5rem;
  background: var(--l-amber);
  color: var(--l-on-amber);
  transform: translateY(-200%);
}

.landing-skip:focus {
  transform: none;
}
</style>
