<template>
  <div
    v-if="canMutate"
    :class="
      compact
        ? 'contents'
        : 'flex flex-col gap-3 rounded-xl border border-gray-200/80 bg-white/60 p-3 dark:border-gray-800 dark:bg-gray-900/40'
    "
  >
    <div
      :class="
        compact
          ? 'contents'
          : 'flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center'
      "
    >
      <UButton
        color="primary"
        :variant="'soft'"
        :size="compact ? 'sm' : 'md'"
        class="w-full sm:w-auto"
        label="ملء الشواغر"
        icon="i-mdi-check-all"
        :loading="patching"
        :disabled="patching"
        @click="runAllApplicable"
      />
      <template v-if="showRandom && !compact">
        <USelect
          v-model="targetPlaceId"
          :items="placeOptions"
          value-key="value"
          label-key="label"
          placeholder="المكان"
          class="w-full sm:max-w-xs"
        />
        <UFieldGroup class="min-w-0 w-full sm:max-w-xs">
          <UInput
            v-model.number="randomCount"
            dir="ltr"
            type="number"
            :min="1"
            placeholder="العدد"
            class="min-w-20"
          />
          <UButton
            color="neutral"
            variant="outline"
            label="لمكان محدد"
            :loading="patching"
            :disabled="!canRunRandom"
            @click="runRandom"
          />
        </UFieldGroup>
      </template>
    </div>
  </div>
</template>

<script lang="ts" setup>
import type { GetTournamentPlace } from "~/features/tournament/models/place";
import {
  getJoinRequestTargetPlaces,
  placeOptionLabel,
} from "~/features/tournament/join-request/composables/joinRequestPlaces.utils";
import { useTournamentJoinRequest } from "~/features/tournament/join-request/composables/TournamentJoinRequest";

const props = withDefaults(
  defineProps<{
    tournamentId: string;
    places: GetTournamentPlace[];
    canMutate: boolean;
    /** Hide place-targeted consider (e.g. dashboard summary). */
    showRandom?: boolean;
    /** Inline toolbar: button only, no wrapper copy. */
    compact?: boolean;
  }>(),
  { showRandom: true, compact: false },
);

const emit = defineEmits<{ success: [] }>();

const targetPlaceId = defineModel<string | null>("targetPlaceId", {
  default: null,
});

const { considerAllApplicable, considerRandom } = useTournamentJoinRequest();

const patching = ref(false);
const randomCount = ref(1);

const targetPlaces = computed(() => getJoinRequestTargetPlaces(props.places));

const placeOptions = computed(() =>
  targetPlaces.value.map((p) => ({
    label: placeOptionLabel(p),
    value: p.id,
  })),
);

const canRunRandom = computed(
  () =>
    props.showRandom &&
    props.canMutate &&
    !patching.value &&
    !!targetPlaceId.value &&
    randomCount.value > 0,
);

async function runAllApplicable() {
  patching.value = true;
  try {
    const ok = await considerAllApplicable(props.tournamentId);
    if (ok) emit("success");
  } finally {
    patching.value = false;
  }
}

async function runRandom() {
  if (!targetPlaceId.value || randomCount.value < 1) return;
  patching.value = true;
  try {
    const ok = await considerRandom(
      props.tournamentId,
      randomCount.value,
      targetPlaceId.value,
    );
    if (ok) emit("success");
  } finally {
    patching.value = false;
  }
}
</script>
