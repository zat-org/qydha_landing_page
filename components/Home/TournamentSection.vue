<template>
  <section id="tournament" class="l-section l-section--alt">
    <div class="l-container">
      <div
        class="grid gap-6 lg:grid-cols-2 lg:items-end lg:gap-12"
        data-aos="fade-up"
        data-aos-once="true"
      >
        <div>
          <h2 class="l-title">تبغى تنظم بطولة بلوت… خله علينا</h2>
          <p class="l-lead">من تسجيل اللاعبين .. إلى آخر صكة بالبطولة</p>
        </div>
        <p class="t-intro">
          <span class="t-strong">بطولة بلوت؟</span>
          <span> جلسة أصدقاء؟ </span>
          <span class="t-strong">فعالية كبيرة بجو احترافي؟</span>
          <span class="mt-2 block"
            >مع قيدها تنظّم بطولتك بسهولة، وتظهرها بشكل يليق فيها.</span
          >
        </p>
      </div>

      <div class="t-why">
        <h3 class="t-why-title">ليش تنظم بطولتك مع قيدها؟</h3>
        <p class="l-text">
          لأننا نحول أي بطولة عادية إلى
          <span class="t-strong">تجربة احترافية متكاملة</span>
        </p>
      </div>

      <ul class="t-grid">
        <li
          v-for="feature in features"
          :key="feature.title"
          class="l-panel t-card"
        >
          <UIcon :name="feature.icon" class="t-icon" />
          <h4 class="l-h3">{{ feature.title }}</h4>
          <ul class="t-list">
            <li v-for="item in feature.items" :key="item">{{ item }}</li>
          </ul>
        </li>
      </ul>

      <div class="l-band t-summary">
        <div>
          <h3 class="t-summary-title">الخلاصة؟</h3>
          <p class="t-summary-main">
            قيدها = تنظيم أسهل + شكل أجمل + نتائج أدق + انتشار أوسع
          </p>
          <p class="l-text mt-2">
            إنت ركّز على اللعب والمتعة<br />
            وحنا نهتم بالإدارة… والتنظيم… والتجربة كاملة
          </p>
        </div>
        <div class="t-cta">
          <p class="t-cta-title">🚀 جاهز تنظم بطولتك؟</p>
          <p class="l-text">ابدأ الآن مع قيدها وخَلِّ بطولتك تُحكى</p>
          <button
            type="button"
            class="l-btn l-btn--primary mt-5"
            @click="handleRequestTournament"
          >
            <UIcon name="i-heroicons-trophy" class="text-xl" />
            نظّم بطولتك الآن
            <UIcon name="i-heroicons-arrow-left" class="t-arrow text-xl" />
          </button>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
const features = [
  {
    icon: "i-heroicons-clipboard-document-check",
    title: "نظام تسجيل ذكي",
    items: [
      "تسجيل اللاعبين إلكترونيًا",
      "إدارة الفرق تلقائيًا",
      "كل البيانات محفوظة ومحدّثة لحظة بلحظة",
    ],
  },
  {
    icon: "i-heroicons-calendar-days",
    title: "جدول مباشر يُعرض أمام الجميع",
    items: [
      "موقع مخصص للبطولة",
      "من تأهل | من خرج | نتائج المباريات مباشرة",
      "قابل للعرض على شاشة أمام الجمهور 🎥",
    ],
  },
  {
    icon: "i-heroicons-chart-bar",
    title: "إحصائيات تفصيلية لكل مباراة",
    items: [
      "كم مشترى | كم مشروع | كم كَبُوت",
      "أداء كل فريق بدقة",
      "كلها بيانات تساعدك تصنع بطولة مختلفة فعلًا",
    ],
  },
  {
    icon: "i-heroicons-scale",
    title: "حكام محترفين (أونلاين أو حضوري)",
    items: [
      "حكام معتمدين | قوانين معتمدة",
      "فض أي نزاع فورا",
      "بطولة عادلة بدون توتر",
    ],
  },
  {
    icon: "i-heroicons-sparkles",
    title: "تجهيزات فاخرة للبطولة",
    items: [
      "طاولات بلوت راقية",
      "كراسي مريحة | ورق بلوت فاخر",
      "تجربة تليق باللاعبين 👌",
    ],
  },
  {
    icon: "i-heroicons-video-camera",
    title: "بث مباشر للبطولة",
    items: [
      "ننقل بطولتك مباشرة",
      "على المنصة اللي تختارها",
      "بإخراج احترافي يزيد الحماس والمشاهدة",
    ],
  },
  {
    icon: "i-heroicons-megaphone",
    title: "قوة إعلامية توصل بطولتك للجميع",
    items: [
      "ترويج عبر أكثر من 20 مشهور",
      "أكثر من 100,000 مستخدم داخل تطبيق قيدها",
      "بطولتك ما تكون بس موجودة… بطولتك تكون حديث الناس 🔥",
    ],
  },
];

const handleRequestTournament = () => {
  const whatsappUrl =
    "https://api.whatsapp.com/send/?phone=966508253266&text=%D9%85%D8%B1%D8%AD%D8%A8%D8%A7%D9%8B+%0A%D9%86%D8%AD%D9%86+%D8%B4%D8%B1%D9%83%D8%A9+.......+%D9%86%D8%B1%D8%BA%D8%A8+%D9%81%D9%8A+%D8%AA%D9%86%D8%B8%D9%8A%D9%85+%D8%A8%D8%B7%D9%88%D9%84%D8%A9+%D8%A8%D9%84%D9%88%D8%AA+%D9%81%D9%8A+%D8%AA%D8%A7%D8%B1%D9%8A%D8%AE%3A+%0A%D8%A8%D9%85%D8%AF%D9%8A%D9%86%D8%A9%3A+%0A%D8%B9%D8%AF%D8%AF+%D8%A7%D9%84%D9%84%D8%A7%D8%B9%D8%A8%D9%8A%D9%86%3A+%0A%0A%D9%86%D8%B1%D8%BA%D8%A8+%D9%81%D9%8A+%D8%B9%D8%B1%D8%B6+%D8%B3%D8%B9%D8%B1+%D9%84%D8%AE%D8%AF%D9%85%D8%A7%D8%AA%D9%83%D9%85+%D9%81%D9%8A+%D9%82%D9%8A%D8%AF%D9%87%D8%A7&type=phone_number&app_absent=0";
  window.open(whatsappUrl, "_blank");
};
</script>

<style scoped>
.t-intro {
  font-size: 1.1rem;
  line-height: 1.9;
  color: var(--l-muted);
}

.t-strong {
  font-weight: 700;
  color: var(--l-accent);
}

.t-why {
  margin-block: clamp(2.5rem, 2rem + 2vw, 4rem) 1.5rem;
  padding-block-start: 1.5rem;
  border-block-start: 1px solid var(--l-line);
}

.t-why-title {
  font-size: clamp(1.35rem, 1.2rem + 0.8vw, 1.75rem);
  font-weight: 700;
  line-height: 1.45;
  margin-block-end: 0.25rem;
}

.t-grid {
  display: grid;
  gap: 1rem;
  grid-template-columns: repeat(auto-fit, minmax(min(17rem, 100%), 1fr));
}

.t-card {
  padding: 1.5rem;
  transition: border-color 200ms ease-out;
}

.t-card:hover {
  border-color: var(--l-amber);
}

.t-icon {
  display: block;
  margin-block-end: 0.9rem;
  font-size: 1.75rem;
  color: var(--l-accent);
}

.t-list {
  margin-block-start: 0.75rem;
  display: grid;
  gap: 0.4rem;
  font-size: 0.95rem;
  line-height: 1.7;
  color: var(--l-muted);
}

.t-list li {
  position: relative;
  padding-inline-start: 1rem;
}

.t-list li::before {
  content: "";
  position: absolute;
  inset-inline-start: 0;
  inset-block-start: 0.7em;
  width: 0.35rem;
  height: 0.35rem;
  background: var(--l-amber);
  transform: rotate(45deg);
}

.t-summary {
  display: grid;
  gap: 2rem;
  margin-block-start: clamp(2.5rem, 2rem + 2vw, 4rem);
  padding: clamp(1.5rem, 1rem + 2.5vw, 3rem);
  border-radius: var(--l-radius-l);
  border: 1px solid var(--l-line);
}

.t-summary-title {
  font-size: 1.75rem;
  font-weight: 700;
  line-height: 1.4;
  color: var(--l-accent);
}

.t-summary-main {
  margin-block-start: 0.5rem;
  font-size: 1.2rem;
  font-weight: 600;
  line-height: 1.8;
}

.t-cta-title {
  font-size: 1.35rem;
  font-weight: 700;
  line-height: 1.5;
}

.t-arrow {
  transition: transform 200ms var(--l-ease);
}

.l-btn:hover .t-arrow {
  transform: translateX(-4px);
}

@media (min-width: 1024px) {
  .t-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .t-card:last-child {
    grid-column: 1 / -1;
  }

  .t-card:last-child .t-list {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 1.5rem;
  }

  .t-summary {
    grid-template-columns: 1.2fr 1fr;
    align-items: center;
  }

  .t-cta {
    padding-inline-start: 2.5rem;
    border-inline-start: 1px solid var(--l-line);
  }
}

@media (prefers-reduced-motion: reduce) {
  .l-btn:hover .t-arrow {
    transform: none;
  }
}
</style>
