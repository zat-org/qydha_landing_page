<template>
  <footer class="l-footer">
    <div class="l-container">
      <div
        class="grid grid-cols-1 lg:grid-cols-[1fr_auto_1fr] gap-8 items-center"
      >
        <div class="flex justify-center lg:justify-start">
          <NuxtLink to="/" aria-label="قيدها - الرئيسية">
            <img
              src="@/assets/images/qydha-logo.svg"
              alt="قيدها"
              width="112"
              height="86"
              class="w-28"
            />
          </NuxtLink>
        </div>

        <div class="flex flex-col items-center gap-5">
          <ul class="flex flex-wrap justify-center gap-6">
            <li v-for="link in links" :key="link.href">
              <NuxtLink :to="link.href" class="l-footer-link">{{
                link.text
              }}</NuxtLink>
            </li>
          </ul>
          <div
            class="flex w-full flex-col sm:flex-row sm:flex-wrap justify-center items-stretch sm:items-center gap-3 max-w-xs sm:max-w-none"
          >
            <a :href="`mailto:${email}`" class="l-contact">
              <span dir="ltr" class="truncate text-sm font-medium">{{
                email
              }}</span>
              <span class="l-contact-icon">
                <UIcon name="i-heroicons-envelope" class="h-4 w-4" />
              </span>
            </a>

            <button type="button" class="l-contact" @click="sendMessage">
              <span dir="ltr" class="text-sm font-medium">{{
                phonenumber
              }}</span>
              <span class="l-contact-icon">
                <UIcon name="i-heroicons-phone" class="h-4 w-4" />
              </span>
            </button>
          </div>
        </div>

        <div class="flex justify-center lg:justify-end gap-3">
          <a
            href="https://twitter.com/QydhaApp"
            target="_blank"
            rel="noopener"
            aria-label="قيدها على منصة إكس"
            class="l-social"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="20"
              height="20"
              viewBox="0 0 128 128"
              aria-hidden="true"
            >
              <path
                fill="currentColor"
                d="M75.916 54.2L122.542 0h-11.05L71.008 47.06L38.672 0H1.376l48.898 71.164L1.376 128h11.05L55.18 78.303L89.328 128h37.296L75.913 54.2ZM60.782 71.79l-4.955-7.086l-39.42-56.386h16.972L65.19 53.824l4.954 7.086l41.353 59.15h-16.97L60.782 71.793Z"
              />
            </svg>
          </a>
          <a
            href="https://www.instagram.com/qydhaapp/"
            target="_blank"
            rel="noopener"
            aria-label="قيدها على إنستغرام"
            class="l-social"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="20"
              height="20"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                fill="currentColor"
                d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"
              />
            </svg>
          </a>
        </div>
      </div>

      <div class="l-copyright">
        <p class="text-sm">
          © {{ new Date().getFullYear() }} Qydha. جميع الحقوق محفوظة
        </p>
      </div>
    </div>
  </footer>
</template>

<script setup lang="ts">
const links = [
  { text: "الشروط والاحكام", href: "/terms-of-use" },
  { text: "سياسة الخصوصية", href: "/privacy-policy" },
];

const email = "customer-support@qydha.com";
const phonenumber = "+966508253266";
const sendMessage = () => {
  const url = `https://wa.me/${phonenumber}`;
  window.open(url, "_blank");
};
</script>

<style scoped>
.l-footer {
  padding-block: 3rem 1.5rem;
  background: var(--l-ground-alt);
  border-block-start: 1px solid var(--l-line);
}

.l-footer-link {
  font-size: 0.95rem;
  font-weight: 500;
  color: var(--l-muted);
  transition: color 160ms ease-out;
}

.l-footer-link:hover {
  color: var(--l-accent);
}

.l-contact {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  min-height: 2.75rem;
  padding-block: 0.3rem;
  padding-inline: 1rem 0.3rem;
  border: 1px solid var(--l-line);
  border-radius: var(--l-radius-s);
  background: var(--l-surface);
  color: var(--l-ink);
  cursor: pointer;
  transition: border-color 160ms ease-out;
}

.l-contact:hover,
.l-social:hover {
  border-color: var(--l-amber);
}

.l-contact-icon {
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: 2rem;
  height: 2rem;
  border-radius: 0.5rem;
  background: var(--l-amber);
  color: var(--l-on-amber);
}

.l-social {
  display: grid;
  place-items: center;
  width: 2.75rem;
  height: 2.75rem;
  border: 1px solid var(--l-line);
  border-radius: var(--l-radius-s);
  background: var(--l-surface);
  color: var(--l-ink);
  transition:
    border-color 160ms ease-out,
    color 160ms ease-out;
}

.l-social:hover {
  color: var(--l-accent);
}

.l-copyright {
  margin-block-start: 2.5rem;
  padding-block-start: 1.5rem;
  border-block-start: 1px solid var(--l-line);
  text-align: center;
  color: var(--l-muted);
}
</style>
