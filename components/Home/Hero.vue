<template>
  <section
    id="hero"
    class="hero relative isolate flex items-center overflow-hidden"
  >
    <div class="hero-backdrop absolute inset-0 -z-10" aria-hidden="true" />

    <div
      class="l-container grid grid-cols-1 items-center gap-4 pb-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-8 lg:pb-10"
    >
      <div class="relative z-10 min-w-0 text-center lg:text-start">
        <h1 class="hero-title font-bold">
          <span class="block">ماتحلى الجلسه</span>
          <span class="hero-title-accent block">إلا بقيدها</span>
        </h1>

        <p
          class="hero-body mx-auto mt-4 max-w-xl text-base sm:text-xl lg:mx-0 lg:mt-6"
        >
          سهلناها عليكم … تطبيق حاسبة بلوت بإنعكاس شاشتين👏
          <br />
          سرعوا اللعب يا شباب حملوا التطبيق وخلونا نشوف لعبكم
        </p>

        <div
          class="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row sm:flex-wrap sm:gap-4 lg:mt-8 lg:justify-start"
        >
          <NuxtLink
            to="#download-section"
            class="l-btn l-btn--primary w-full sm:w-auto"
          >
            <UIcon name="i-heroicons-arrow-down-tray" class="text-xl" />
            حمل التطبيق الان
          </NuxtLink>
          <NuxtLink to="#features" class="l-btn l-btn--ghost w-full sm:w-auto">
            <UIcon name="i-heroicons-information-circle" class="text-xl" />
            تعرف على خدماتنا
          </NuxtLink>
        </div>

        <dl
          class="hero-stats mx-auto mt-6 grid max-w-md grid-cols-3 lg:mx-0 lg:mt-10"
        >
          <div
            v-for="stat in stats"
            :key="stat.label"
            class="hero-stat flex flex-col-reverse items-center gap-1 px-3 lg:items-start lg:first:ps-0"
          >
            <dt class="hero-stat-label text-sm">{{ stat.label }}</dt>
            <dd class="hero-stat-value text-2xl font-bold sm:text-3xl">
              <bdi dir="ltr">{{ stat.value }}</bdi>
            </dd>
          </div>
        </dl>
      </div>

      <div class="flex min-w-0 flex-col items-center">
        <div
          class="hero-stage relative w-full"
          aria-hidden="true"
          @click="toggleScene"
        >
          <div
            class="hero-fallback absolute inset-0"
            :class="{
              'is-hidden': sceneState === 'ready',
              'is-shown': sceneState === 'failed',
            }"
          >
            <template v-if="scene === 'cards'">
              <span
                v-for="(card, i) in fallbackCards"
                :key="i"
                class="hero-fallback-card"
                :class="{ 'is-back': card.back }"
                :style="{ '--i': i - 2 }"
              >
                <template v-if="!card.back">
                  <span
                    class="hero-fallback-rank"
                    :class="{ 'is-red': card.red }"
                    >{{ card.rank }}</span
                  >
                  <span
                    class="hero-fallback-suit"
                    :class="{ 'is-red': card.red }"
                    >{{ card.suit }}</span
                  >
                </template>
              </span>
            </template>
            <template v-else>
              <span
                v-for="phone in fallbackPhones"
                :key="phone.src"
                class="hero-fallback-phone"
                :style="{ '--i': phone.i }"
              >
                <img
                  :src="phone.src"
                  alt=""
                  width="1170"
                  height="2532"
                  loading="lazy"
                  decoding="async"
                />
              </span>
            </template>
          </div>

          <ClientOnly>
            <LazyHomeHeroCardsScene
              class="hero-canvas"
              :class="{ 'is-ready': sceneState === 'ready' }"
              :mode="scene"
              @ready="sceneState = 'ready'"
              @fail="sceneState = 'failed'"
            />
          </ClientOnly>
        </div>

        <div class="hero-switch" role="group" aria-label="اختر العرض">
          <button
            v-for="option in sceneOptions"
            :key="option.value"
            type="button"
            class="hero-switch-btn"
            :aria-pressed="scene === option.value"
            @click="scene = option.value"
          >
            <UIcon :name="option.icon" class="text-lg" />
            {{ option.label }}
          </button>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import type { HeroScene } from "~/composables/useHeroCardsScene";
import homeImg from "~/assets/images/home_page-portrait.jpeg";
import balootImg from "~/assets/images/baloot_page-portrait.jpeg";
import subscriptionImg from "~/assets/images/subscription_page-portrait.jpeg";

const sceneState = ref<"loading" | "ready" | "failed">("loading");
const scene = ref<HeroScene>("cards");
const toggleScene = () => {
  scene.value = scene.value === "cards" ? "phones" : "cards";
};

const sceneOptions: { value: HeroScene; label: string; icon: string }[] = [
  { value: "cards", label: "أوراق البلوت", icon: "i-heroicons-square-2-stack" },
  {
    value: "phones",
    label: "التطبيق",
    icon: "i-heroicons-device-phone-mobile",
  },
];

const stats = [
  { value: "+150K", label: "تنزيلات" },
  { value: "50K+", label: "مستخدمين" },
  { value: "4.8", label: "تقييم" },
];

const fallbackCards = [
  { rank: "", suit: "", red: false, back: true },
  { rank: "10", suit: "♣", red: false, back: false },
  { rank: "K", suit: "♦", red: true, back: false },
  { rank: "J", suit: "♥", red: true, back: false },
  { rank: "A", suit: "♠", red: false, back: false },
];

const fallbackPhones = [
  { src: subscriptionImg, i: -1 },
  { src: balootImg, i: 1 },
  { src: homeImg, i: 0 },
];
</script>

<style scoped>
.hero {
  min-height: 100svh;
  padding-block-start: calc(var(--l-header) + 1.5rem);
  background: var(--l-ground);
  color: var(--l-ink);
}

.l-btn--primary {
  color: #ffffff;
}

.hero-backdrop {
  background:
    radial-gradient(60% 70% at 26% 52%, var(--l-wash-plum) 0%, transparent 70%),
    radial-gradient(
      40% 45% at 18% 88%,
      var(--l-wash-orange) 0%,
      transparent 70%
    ),
    radial-gradient(50% 50% at 85% 0%, var(--l-wash-navy) 0%, transparent 70%),
    var(--l-ground);
}

.hero-backdrop::after {
  content: "";
  position: absolute;
  inset: 0;
  background-image: radial-gradient(
    color-mix(in oklch, var(--l-ink) 7%, transparent) 1px,
    transparent 1px
  );
  background-size: 22px 22px;
  mask-image: radial-gradient(70% 70% at 30% 50%, #000 0%, transparent 75%);
}

.hero-title {
  font-size: clamp(2.4rem, 1.6rem + 3.4vw, 4.25rem);
  line-height: 1.35;
  color: var(--l-ink);
}

.hero-title-accent {
  color: var(--l-accent-display);
}

.hero-body {
  color: var(--l-muted);
  line-height: 1.8;
  text-wrap: pretty;
}

.hero-stats {
  border-block-start: 1px solid var(--l-line);
  padding-block-start: 1.25rem;
}

.hero-stat + .hero-stat {
  border-inline-start: 1px solid var(--l-line);
}

.hero-stat-value {
  color: var(--l-accent-display);
  line-height: 1.3;
}

.hero-stat-label {
  color: var(--l-muted);
  line-height: 1.6;
}

.hero-stage {
  height: clamp(17rem, 80vw, 26rem);
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}

.hero-canvas {
  opacity: 0;
  transition: opacity 400ms ease-out;
}

.hero-canvas.is-ready {
  opacity: 1;
}

.hero-switch {
  display: inline-flex;
  gap: 0.25rem;
  padding: 0.25rem;
  border: 1px solid var(--l-line);
  border-radius: 999px;
  background: var(--l-surface);
  box-shadow: var(--l-shadow);
}

.hero-switch-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  min-height: 2.5rem;
  padding-inline: 1rem;
  border-radius: 999px;
  font-size: 0.9rem;
  font-weight: 600;
  color: var(--l-muted);
  cursor: pointer;
  transition:
    background-color 180ms ease-out,
    color 180ms ease-out;
}

.hero-switch-btn:hover {
  color: var(--l-ink);
}

.hero-switch-btn[aria-pressed="true"] {
  background: var(--l-ink);
  color: var(--l-ground);
}

/* Held back briefly so the static cards only appear when the scene is slow or unavailable. */
.hero-fallback {
  animation: hero-fallback-in 400ms ease-out 1.6s both;
}

.hero-fallback.is-shown {
  animation: none;
  opacity: 1;
}

.hero-fallback.is-hidden {
  animation: none;
  opacity: 0;
  visibility: hidden;
}

@keyframes hero-fallback-in {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

.hero-fallback-card {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 7.5rem;
  aspect-ratio: 5 / 7;
  border-radius: 0.7rem;
  background: #fbf4e6;
  border: 2px solid #2a2f5c;
  box-shadow: var(--l-shadow);
  transform-origin: 50% 120%;
  transform: translate(-50%, -55%) rotate(calc(var(--i) * 16deg));
  color: #1b1f45;
  direction: ltr;
}

.dark .hero-fallback-card:not(.is-back) {
  border-color: #ff7a1a;
}

.hero-fallback-card.is-back {
  background:
    repeating-linear-gradient(
      45deg,
      rgb(245 158 11 / 0.2) 0 2px,
      transparent 2px 12px
    ),
    repeating-linear-gradient(
      -45deg,
      rgb(245 158 11 / 0.2) 0 2px,
      transparent 2px 12px
    ),
    linear-gradient(160deg, #262b63, #4a2050);
  border: 4px solid #fbf4e6;
  outline: 2px solid var(--l-orange);
  outline-offset: -9px;
}

.hero-fallback-rank {
  position: absolute;
  inset-block-start: 0.4rem;
  inset-inline-start: 0.5rem;
  font-family: Georgia, serif;
  font-weight: 700;
  font-size: 1.25rem;
}

.hero-fallback-suit {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  font-family: Georgia, serif;
  font-size: 3rem;
}

.is-red {
  color: #d8341a;
}

.hero-fallback-phone {
  position: absolute;
  left: 50%;
  top: 50%;
  height: calc(88% - var(--i) * var(--i) * 12%);
  aspect-ratio: 1170 / 2532;
  padding: 0.3rem;
  border-radius: 1.6rem;
  background: #0f1128;
  box-shadow:
    0 0 0 1px #4a5090,
    var(--l-shadow);
  transform: translate(calc(-50% + var(--i) * 62%), -50%)
    rotate(calc(var(--i) * 8deg));
}

.hero-fallback-phone img {
  width: 100%;
  height: 100%;
  border-radius: 1.3rem;
  object-fit: cover;
}

@media (max-width: 1023px) {
  .hero-body {
    text-wrap: balance;
  }

  .hero-backdrop {
    background:
      radial-gradient(
        80% 40% at 50% 80%,
        var(--l-wash-plum) 0%,
        transparent 70%
      ),
      radial-gradient(
        60% 25% at 30% 100%,
        var(--l-wash-orange) 0%,
        transparent 70%
      ),
      var(--l-ground);
  }
}

@media (min-width: 1024px) {
  .hero-stage {
    width: calc(100% + 5rem);
    height: min(38rem, calc(100svh - 12rem));
    min-height: 26rem;
    margin-inline: -2rem -3rem;
  }

  .hero-fallback-card {
    width: 10rem;
  }
}
</style>
