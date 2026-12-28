<template>
  <div ref="host" class="veto-scene" aria-hidden="true" />
</template>

<script setup lang="ts">
import { useVetoObsScene } from "~/features/veto/composables/useVetoObsScene";
import type { VetoSceneState } from "~/features/veto/composables/useVetoObsScene";

const props = defineProps<VetoSceneState & { preview?: boolean }>();
const emit = defineEmits<{ ready: []; fail: [] }>();
const host = ref<HTMLElement | null>(null);

const scene = useVetoObsScene(
  host,
  () => ({
    design: props.design,
    items: props.items,
    entering: props.entering,
    flashes: props.flashes,
    pops: props.pops,
  }),
  !!props.preview,
  () => emit("ready"),
  () => emit("fail"),
);

defineExpose({ isCardOnScreen: scene.isCardOnScreen });
</script>

<style scoped>
.veto-scene {
  pointer-events: none;
  overflow: hidden;
}
</style>
