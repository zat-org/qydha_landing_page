<template>
  <section id="statistics" class="l-section l-band s-band">
    <div
      class="l-container grid gap-10 md:grid-cols-2 md:gap-0"
      data-aos="fade-up"
      data-aos-once="true"
    >
      <div v-for="stat in stats" :key="stat.title" class="s-item">
        <div class="s-value" :class="{ 's-value--blue': stat.blue }">
          <bdi dir="ltr">{{ stat.value }}</bdi>
        </div>
        <h3 class="s-title">{{ stat.title }}</h3>
        <p class="l-text">{{ stat.text }}</p>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
const stats = [
  {
    value: "150,000 +",
    title: "عدد التنزيلات",
    text: "تطبيق قيدها يحظى بثقة المستخدمين",
    blue: false,
  },
  {
    value: "50,000 +",
    title: "عدد المستخدمين",
    text: "مجتمع نشط من محبي البلوت",
    blue: true,
  },
];
</script>

<style scoped>
.s-band {
  padding-block: clamp(3.5rem, 3rem + 3vw, 5.5rem);
  background:
    radial-gradient(
      40% 60% at 50% 0%,
      rgb(255 110 50 / 0.28) 0%,
      transparent 70%
    ),
    #222653;
}

.dark .s-band {
  border-block: 1px solid var(--l-line);
}

.s-item {
  text-align: center;
  padding-inline: 1rem;
}

.s-value {
  font-size: clamp(2.75rem, 2rem + 3.5vw, 4.75rem);
  font-weight: 700;
  line-height: 1.2;
  color: #ffffff;
  text-shadow: 0 4px 0 rgb(0 0 0 / 0.45);
}

.s-value--blue {
  color: #8fb8ff;
}

.s-title {
  margin-block: 0.75rem 0.25rem;
  font-size: 1.35rem;
  font-weight: 700;
  line-height: 1.5;
  color: var(--l-accent);
}

@media (min-width: 768px) {
  .s-item + .s-item {
    border-inline-start: 1px solid var(--l-line);
  }
}
</style>
