<template>
  <section
    id="hero"
    class="flex justify-center items-center min-h-[90vh] relative overflow-hidden bg-white dark:bg-gray-900"
  >
    <!-- Background decoration -->
    <div
      class="absolute inset-0 bg-linear-to-br from-amber-50/50 to-blue-50/50 dark:from-gray-800/50 dark:to-gray-900/50"
    ></div>
    <div
      class="absolute inset-0 bg-center bg-no-repeat opacity-10 dark:opacity-5"
    ></div>

    <!-- Animated gradient overlay -->
    <div
      class="absolute inset-0 bg-linear-to-r from-transparent via-white/5 to-transparent dark:via-gray-800/5 animate-shimmer bg-size-[200%_100%]"
    ></div>

    <div
      class="container mx-auto px-4 sm:px-4 flex flex-col lg:flex-row items-center justify-between gap-12 relative z-10"
    >
      <div class="w-full lg:w-1/2 space-y-8 text-center lg:text-right">
        <div class="space-y-5">
          <h2
            class="text-4xl sm:text-5xl lg:text-6xl font-bold text-gray-900 dark:text-white leading-loose dark:drop-shadow-lg"
          >
            <span
              class="py-2 bg-linear-to-r from-gray-900 to-gray-700 dark:from-primary-400 dark:to-primary-600 bg-clip-text text-transparent"
            >
              ماتحلى الجلسه
            </span>
            <br />

            <span class="text-gray-900 dark:text-gray-100 inline-block"
              >إلا بقيدها</span
            >
          </h2>
          <p
            class="text-lg sm:text-xl text-gray-700 dark:text-gray-300 leading-relaxed max-w-2xl mx-auto lg:mx-0"
          >
            سهلناها عليكم … تطبيق حاسبة بلوت بإنعكاس شاشتين👏
            <br />
            سرعوا اللعب يا شباب حملوا التطبيق وخلونا نشوف لعبكم
          </p>
        </div>

        <div
          class="flex flex-col sm:flex-row gap-4 sm:gap-6 justify-center lg:justify-start items-center"
        >
          <UButton
            color="primary"
            class="w-full sm:w-auto px-8 sm:px-10 py-3 sm:py-4 text-base sm:text-lg font-semibold shadow-lg hover-lift"
            to="#download-section"
            padded
          >
            <span class="flex items-center justify-center gap-2">
              <UIcon name="i-heroicons-arrow-down-tray" class="text-xl" />
              حمل التطبيق الان
            </span>
          </UButton>
          <UButton
            color="secondary"
            variant="outline"
            class="w-full sm:w-auto px-8 sm:px-10 py-3 sm:py-4 text-base sm:text-lg font-semibold hover-lift"
            to="#features"
            padded
          >
            <span class="flex items-center justify-center gap-2">
              <UIcon name="i-heroicons-information-circle" class="text-xl" />
              تعرف على خدماتنا
            </span>
          </UButton>
        </div>

        <div class="grid grid-cols-3 gap-4 sm:gap-8 pt-4">
          <div class="text-center">
            <div
              class="text-xl sm:text-2xl font-bold text-primary-500 dark:text-primary-400"
            >
              +150K
            </div>
            <div class="text-xs sm:text-sm text-gray-600 dark:text-gray-400">
              تنزيلات
            </div>
          </div>
          <div class="text-center">
            <div
              class="text-xl sm:text-2xl font-bold text-primary-500 dark:text-primary-400"
            >
              50K+
            </div>
            <div class="text-xs sm:text-sm text-gray-600 dark:text-gray-400">
              مستخدمين
            </div>
          </div>
          <div class="text-center">
            <div
              class="text-xl sm:text-2xl font-bold text-primary-500 dark:text-primary-400"
            >
              4.8
            </div>
            <div class="text-xs sm:text-sm text-gray-600 dark:text-gray-400">
              تقييم
            </div>
          </div>
        </div>
      </div>

      <!-- Images container - hidden on mobile -->
      <div class="hidden lg:block w-1/2 relative">
        <div class="flex justify-center items-center h-full w-full">
          <div class="relative h-[600px] w-[360px]">
            <div
              v-for="phone in phones"
              :key="phone.src"
              class="absolute"
              :class="phone.position"
            >
              <div
                class="phone-frame relative rounded-[2.75rem] bg-gray-900 p-2.5 shadow-2xl ring-1 ring-gray-700/60 dark:ring-gray-600 hover-scale"
                :class="phone.width"
              >
                <!-- Side buttons -->
                <span
                  class="absolute -left-[3px] top-24 h-8 w-[3px] rounded-l bg-gray-800"
                ></span>
                <span
                  class="absolute -left-[3px] top-36 h-12 w-[3px] rounded-l bg-gray-800"
                ></span>
                <span
                  class="absolute -right-[3px] top-32 h-16 w-[3px] rounded-r bg-gray-800"
                ></span>

                <!-- Screen -->
                <div
                  class="relative overflow-hidden rounded-[2.25rem] bg-black aspect-[1170/2532]"
                >
                  <!-- Dynamic island -->
                  <span
                    class="absolute top-2 left-1/2 -translate-x-1/2 z-10 h-5 w-20 rounded-full bg-black"
                  ></span>
                  <img
                    :src="phone.src"
                    :alt="phone.alt"
                    width="1170"
                    height="2532"
                    :loading="phone.main ? 'eager' : 'lazy'"
                    :fetchpriority="phone.main ? 'high' : 'auto'"
                    decoding="async"
                    class="h-full w-full object-cover object-top dark:brightness-90"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import homeImg from "~/assets/images/home_page-portrait.jpeg";
import balootImg from "~/assets/images/baloot_page-portrait.jpeg";
import subscriptionImg from "~/assets/images/subscription_page-portrait.jpeg";

const phones = [
  {
    src: balootImg,
    alt: "",
    width: "w-[230px]",
    position:
      "top-1/2 right-0 -translate-y-1/2 translate-x-1/3 rotate-15 z-10",
    main: false,
  },
  {
    src: subscriptionImg,
    alt: "",
    width: "w-[230px]",
    position:
      "top-1/2 left-0 -translate-y-1/2 -translate-x-1/3 rotate-[-15deg] z-10",
    main: false,
  },
  {
    src: homeImg,
    alt: "تطبيق قيدها",
    width: "w-[270px]",
    position: "top-0 left-1/2 -translate-x-1/2 z-20",
    main: true,
  },
];
</script>

<style scoped>
@keyframes pulse-glow {
  0%,
  100% {
    box-shadow:
      0 0 20px rgba(245, 158, 11, 0.5),
      0 0 40px rgba(245, 158, 11, 0.3);
  }
  50% {
    box-shadow:
      0 0 30px rgba(245, 158, 11, 0.8),
      0 0 60px rgba(245, 158, 11, 0.5);
  }
}

@keyframes bounce-slow {
  0%,
  100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(-5px);
  }
}

.animate-pulse-glow {
  animation: pulse-glow 2s ease-in-out infinite;
}

.animate-bounce-slow {
  animation: bounce-slow 2s ease-in-out infinite;
}

.phone-frame {
  box-shadow:
    inset 0 0 0 2px rgba(255, 255, 255, 0.08),
    0 25px 50px -12px rgba(0, 0, 0, 0.45);
}

.delay-300 {
  animation-delay: 0.3s;
}
</style>
