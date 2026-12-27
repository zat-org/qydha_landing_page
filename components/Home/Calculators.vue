<template>
  <section id="calculators" class="l-section">
    <div class="l-container">
      <div class="l-head" data-aos="fade-up" data-aos-once="true">
        <h2 class="l-title">حاسبات قيدها</h2>
        <p class="l-lead">اختر العبة اللى تريدها وحنا نقيدها</p>
      </div>

      <div class="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        <article
          v-for="game in games"
          :key="game.title"
          class="l-panel c-card"
          :class="`c-${game.key}`"
        >
          <div class="c-art">
            <img
              :src="game.image"
              :alt="game.title"
              width="112"
              height="112"
              loading="lazy"
            />
            <span v-if="game.soon" class="l-badge c-soon">قريبا</span>
          </div>
          <div class="c-body">
            <h3 class="c-title">{{ game.title }}</h3>
            <ul class="c-meta">
              <li v-for="meta in game.meta" :key="meta.text">
                <UIcon :name="meta.icon" class="c-meta-icon" />
                <span>{{ meta.text }}</span>
              </li>
            </ul>
            <p class="c-rules-title">طريقة اللعبة:</p>
            <ol class="c-rules">
              <li v-for="rule in game.rules" :key="rule">{{ rule }}</li>
            </ol>
          </div>
        </article>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import baloot from "~/assets/images/baloot.svg";
import hand from "~/assets/images/hand.svg";
import trex from "~/assets/images/trex.svg";

const cards = "i-heroicons-square-2-stack";
const players = "i-heroicons-user-group";
const teams = "i-heroicons-users";

const games = [
  {
    key: "baloot",
    title: "حاسبة بلوت",
    image: baloot,
    soon: false,
    meta: [
      { icon: cards, text: "عدد الورق: (32 ورقة)" },
      { icon: players, text: "عدد اللاعبين: 4 لاعبين" },
      { icon: teams, text: "عدد الفرق: فريقين (كل فريق لاعبين)" },
    ],
    rules: [
      "عدة جولات",
      "الفائز الذي جمع عدد نقاط من الجولات بناء على ورق اللعب",
    ],
  },
  {
    key: "hand",
    title: "حاسبة هاند",
    image: hand,
    soon: false,
    meta: [
      { icon: cards, text: "عدد الورق (52 ورقة)" },
      { icon: players, text: "عدد اللاعبين 2 إلى 5 لاعب" },
    ],
    rules: [
      "تكوين مجموعات من الأوراق (تسلسلات أو مجموعات من نفس القيمة) لإنهاء يدك بأسرع وقت ممكن",
      "تتم اللعبة على عدة جولات",
      "يسعى اللاعبون لتقليل مجموع نقاطهم، إذ أن الأوراق المتبقية في يد اللاعب تحتسب كنقاط سلبية عند الجولة انتهاء",
      "الفائز باللعبة الذي يجمع أقل عدد من النقاط بعد عدد محدد من الجولات.",
    ],
  },
  {
    key: "trex",
    title: "حاسبة تريكس",
    image: trex,
    soon: true,
    meta: [{ icon: players, text: "عدد اللاعبين: 4 لاعبين" }],
    rules: [
      "خمس ألعاب مختلفة تُلعب على مدار أربع جولات",
      'الألعاب الخمس بالترتيب هي: "التريكس"، "الملكة"، "اللطوش"، "الديناري"، و"الكبوش" في كل جولة يتم تعيين "ملك" (اللاعب الذي يختار ترتيب الألعاب)',
    ],
  },
];
</script>

<style scoped>
.c-baloot {
  --c-from: #1d1a45;
  --c-to: #6b2a63;
}
.c-hand {
  --c-from: #0d1a3d;
  --c-to: #133a8a;
}
.c-trex {
  --c-from: #141c3d;
  --c-to: #1b6b6a;
}

.c-card {
  overflow: hidden;
}

.c-art {
  position: relative;
  display: grid;
  place-items: center;
  height: 11rem;
  background: linear-gradient(180deg, var(--c-from), var(--c-to));
}

.c-art img {
  width: 7rem;
  height: 7rem;
  object-fit: contain;
}

.c-soon {
  position: absolute;
  inset-block-start: 1rem;
  inset-inline-end: 1rem;
}

.c-body {
  padding: 1.5rem;
}

.c-title {
  font-size: 1.4rem;
  font-weight: 700;
  line-height: 1.45;
}

.c-meta {
  display: grid;
  gap: 0.5rem;
  margin-block: 1rem;
  padding-block-end: 1rem;
  border-block-end: 1px solid var(--l-line);
  font-size: 0.95rem;
  line-height: 1.6;
}

.c-meta li {
  display: flex;
  align-items: center;
  gap: 0.6rem;
}

.c-meta-icon {
  flex-shrink: 0;
  font-size: 1.15rem;
  color: var(--l-accent);
}

.c-rules-title {
  font-weight: 600;
  color: var(--l-accent);
  margin-block-end: 0.4rem;
}

.c-rules {
  display: grid;
  gap: 0.4rem;
  padding-inline-start: 1.25rem;
  list-style: decimal;
  font-size: 0.95rem;
  line-height: 1.8;
  color: var(--l-muted);
}
</style>
