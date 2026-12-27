<template>
  <section id="blogs" class="l-section l-section--alt">
    <div class="l-container grid items-center gap-10 lg:grid-cols-2 lg:gap-14">
      <div data-aos="fade-up" data-aos-once="true">
        <h2 class="l-title">
          دليل ألعاب قيدها
          <span class="l-badge ms-2">قريبا</span>
        </h2>
        <p class="l-lead">
          اكتشف أحدث المقالات والنصائح حول ألعاب البلوت والبطولات
        </p>

        <ul class="mt-8 grid gap-4 sm:grid-cols-2">
          <li class="l-panel b-topic">
            <UIcon name="i-heroicons-book-open" class="b-icon" />
            <h3 class="l-h3">مقالات تعليمية</h3>
            <p class="l-text">تعلم أساسيات وقواعد البلوت</p>
          </li>
          <li class="l-panel b-topic">
            <UIcon name="i-heroicons-trophy" class="b-icon" />
            <h3 class="l-h3">أخبار البطولات</h3>
            <p class="l-text">تابع أحدث أخبار البطولات المحلية</p>
          </li>
        </ul>
      </div>

      <div class="b-art">
        <img
          src="@/assets/images/blogs.svg"
          alt="معاينة دليل ألعاب قيدها"
          loading="lazy"
        />
      </div>
    </div>
  </section>
</template>

<style scoped>
.b-topic {
  padding: 1.25rem;
}

.b-icon {
  display: block;
  margin-block-end: 0.6rem;
  font-size: 1.5rem;
  color: var(--l-accent);
}

.b-art {
  padding: clamp(1rem, 3vw, 2rem);
  border-radius: var(--l-radius-l);
  border: 1px solid var(--l-line);
  background: #ffffff;
}

.b-art img {
  display: block;
  width: 100%;
  height: auto;
}
</style>
