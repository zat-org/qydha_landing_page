<template>
  <section id="clients" class="l-section">
    <div
      class="l-container grid items-center gap-8 md:grid-cols-[1fr_auto]"
      data-aos="fade-up"
      data-aos-once="true"
    >
      <h2 class="l-title">شركائنا بالنجاح</h2>
      <div class="grid grid-cols-2 gap-4 sm:flex sm:gap-6">
        <div class="p-tile">
          <img
            src="@/assets/images/zat-logo-black.svg"
            alt="زات"
            width="160"
            height="160"
            loading="lazy"
          />
        </div>
        <div class="p-tile">
          <img
            src="@/assets/images/sportMinsLogo.svg"
            alt="وزارة الرياضة"
            width="160"
            height="160"
            loading="lazy"
          />
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.p-tile {
  display: grid;
  place-items: center;
  aspect-ratio: 1;
  padding: 1.25rem;
  border-radius: var(--l-radius-m);
  border: 1px solid var(--l-line);
  background: #ffffff;
}

.p-tile img {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

@media (min-width: 640px) {
  .p-tile {
    width: 12rem;
  }
}
</style>
