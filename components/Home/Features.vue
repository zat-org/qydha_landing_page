<template>
  <section id="features" class="l-section l-section--alt">
    <div class="l-container">
      <div class="l-head" data-aos="fade-up" data-aos-once="true">
        <h2 class="l-title">خدمات عبر تطبيق قيدها</h2>
      </div>

      <ul class="grid gap-x-12 md:grid-cols-2">
        <li v-for="feature in features" :key="feature.title" class="f-item">
          <UIcon :name="feature.icon" class="f-icon" />
          <div>
            <h3 class="l-h3">{{ feature.title }}</h3>
            <p class="l-text mt-1">{{ feature.description }}</p>
          </div>
        </li>
      </ul>
    </div>
  </section>
</template>

<script setup lang="ts">
const features = [
  {
    icon: "i-heroicons-trophy",
    title: "تنظيم وإدارة البطولات",
    description:
      "يمكنك إنشاء بطولات بلوت بسهولة، تحديد القواعد والمراحل، وتوزيع الجداول بشكل احترافي ليحصل كل لاعب على تجربة منظمة وعادلة.",
  },
  {
    icon: "i-heroicons-video-camera",
    title: "نقل وإخراج بثوث مباشرة للألعاب",
    description:
      "أدوات مخصصة لنقل المباريات وبثها بشكل مباشر بجودة عالية، مع خيارات الإخراج الاحترافي التي تضيف متعة للمشاهدة.",
  },
  {
    icon: "i-heroicons-scale",
    title: "توفير حكام بلوت",
    description:
      "إمكانية طلب حكام معتمدين للإشراف على المباريات وضمان تطبيق القوانين بشكل عادل ومنظم.",
  },
  {
    icon: "i-heroicons-chat-bubble-left-right",
    title: "استشارات تحكيمية للألعاب أونلاين على مدار ٢٤ ساعة",
    description:
      "دعم تحكيمي متواصل متاح على مدار اليوم لحل أي نزاعات أو استفسارات تخص القوانين أثناء المباريات.",
  },
  {
    icon: "i-heroicons-calculator",
    title: "حاسبات ألعاب",
    description:
      "أدوات ذكية لحساب النقاط والنتائج تلقائياً، مما يوفر الوقت ويقلل من الأخطاء اليدوية.",
  },
  {
    icon: "i-heroicons-chart-bar",
    title: "تقديم احصائيات و تحليل دقيق لمباريات البلوت",
    description:
      "لوحات تحليل متقدمة تعرض بيانات تفصيلية عن أداء اللاعبين والمباريات لمساعدتك على تحسين استراتيجياتك.",
  },
];
</script>

<style scoped>
.f-item {
  display: flex;
  gap: 1.1rem;
  padding-block: 1.75rem;
  border-block-start: 1px solid var(--l-line);
}

.f-icon {
  flex-shrink: 0;
  margin-block-start: 0.15rem;
  font-size: 1.6rem;
  color: var(--l-accent);
}
</style>
