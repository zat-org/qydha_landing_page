<template>
  <section id="download-section" class="l-section">
    <div class="l-container">
      <div class="l-band d-panel" data-aos="fade-up" data-aos-once="true">
        <div class="text-center lg:text-start">
          <h2 class="l-title">
            <span class="block">حمل تطبيق قيدها</span>
            <span class="d-sub block">للهواتف الذكية مجانا</span>
          </h2>
          <p class="l-lead">
            يمكنك الآن عبر تطبيق "قيدها" إدارة جميع عمليات حساب نقاط البلوت
            وإدارة الجولات بشكل تلقائي تمامًا في جميع الباقات الخاصة بتطبيق
            "قيدها". كما تتوفر خدمات خاصة في الباقات المميزة. اشترك الآن واحصل
            على هذه المميزات الاستثنائية!
          </p>
          <div
            class="mt-8 flex flex-wrap justify-center gap-3 sm:gap-4 lg:justify-start"
          >
            <a
              href="https://apps.apple.com/in/app/qydha/id6446068415"
              target="_blank"
              rel="noopener"
              class="d-badge"
              aria-label="حمّل قيدها من آب ستور"
            >
              <img
                src="/images/app_store_badge_ar.svg"
                class="w-[8.5rem] sm:w-44"
                alt="حمّل قيدها من آب ستور"
              />
            </a>
            <a
              href="https://play.google.com/store/apps/details?id=com.qydha&pli=1"
              target="_blank"
              rel="noopener"
              class="d-badge"
              aria-label="حمّل قيدها من جوجل بلاي"
            >
              <img
                src="/images/google_store_badge_ar.svg"
                class="w-[8.5rem] sm:w-44"
                alt="حمّل قيدها من جوجل بلاي"
              />
            </a>
          </div>
        </div>

        <div class="d-visual">
          <div class="d-phone">
            <img
              src="@/assets/images/home_page-portrait.jpeg"
              width="1170"
              height="2532"
              loading="lazy"
              decoding="async"
              alt="معاينة تطبيق قيدها"
            />
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.d-panel {
  display: grid;
  gap: 2.5rem;
  align-items: center;
  overflow: hidden;
  padding: clamp(1.75rem, 1rem + 3vw, 4rem);
  padding-block-end: 0;
  border-radius: var(--l-radius-l);
  border: 1px solid var(--l-line);
  background:
    radial-gradient(
      60% 80% at 15% 70%,
      rgb(255 90 20 / 0.35) 0%,
      transparent 70%
    ),
    radial-gradient(60% 80% at 90% 0%, rgb(91 37 87 / 0.9) 0%, transparent 70%),
    #1d2145;
}

.d-sub {
  font-size: 0.75em;
  color: var(--l-accent);
}

.d-badge {
  display: block;
  border-radius: 0.6rem;
  transition: transform 180ms var(--l-ease);
}

.d-badge:hover {
  transform: translateY(-2px);
}

.d-visual {
  display: flex;
  justify-content: center;
  align-self: end;
  height: 20rem;
  overflow-x: visible;
  overflow-y: clip;
  padding-block-start: 1rem;
}

.d-phone {
  width: min(14rem, 85%);
  height: max-content;
  padding: 0.45rem;
  border-radius: 2.25rem;
  background: #0f1128;
  box-shadow:
    0 0 0 2px #4a5090,
    0 30px 60px -20px rgb(0 0 0 / 0.7);
  transform: rotate(-6deg);
}

.d-phone img {
  display: block;
  width: 100%;
  height: auto;
  border-radius: 1.85rem;
}

@media (min-width: 1024px) {
  .d-panel {
    grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr);
    padding-block: 0;
  }

  .d-panel > :first-child {
    padding-block: 4rem;
  }

  .d-visual {
    height: 28rem;
    padding-block-start: 3rem;
  }

  .d-phone {
    width: 17rem;
  }
}

@media (prefers-reduced-motion: reduce) {
  .d-badge:hover {
    transform: none;
  }
}
</style>
