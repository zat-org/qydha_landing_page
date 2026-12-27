<template>
  <div ref="host" class="absolute inset-0" aria-hidden="true" />
</template>

<script setup lang="ts">
import {
  useHeroCardsScene,
  type HeroScene,
} from "~/composables/useHeroCardsScene";

const props = defineProps<{ mode: HeroScene }>();
const emit = defineEmits<{ ready: []; fail: [] }>();
const host = ref<HTMLElement | null>(null);

const colorMode = useColorMode();
const dark = computed(() => colorMode.value === "dark");

useHeroCardsScene(
  host,
  toRef(props, "mode"),
  dark,
  () => emit("ready"),
  () => emit("fail"),
);
</script>
