<script setup lang="ts">
import adv from '../art/adv.svg'
import cloud from '../art/cloud.svg'
import cook from '../art/cook.svg'
import element from '../art/element.svg'
import together from '../art/together.webp'
import valaxy from '../art/valaxy.png'
import { essay, essayUrl, yearbook } from '../game/level'

defineEmits<{ close: [], visit: [x: number] }>()
const marks = { adv, element, valaxy, cook, cloud }
</script>

<template>
  <div class="pin">
    <button class="close" autofocus type="button" aria-label="合上手记" @click="$emit('close')">
      <svg aria-hidden="true" viewBox="0 0 24 24"><path d="m6 6 12 12M6 18 18 6" /></svg>
    </button>
  </div>
  <article class="journal">
    <section class="cover">
      <h2 id="journal-title">
        <em>2026</em> 年终手记
      </h2>
      <figure>
        <img :src="together" alt="云游君和小云站在开满野花的山坡上，一起挥手">
        <figcaption>
          云游君和小云，摄于《云游记》
        </figcaption>
      </figure>
      <p class="note">
        八年前，我想做个游戏，让纸飞机飞进宇宙。<br>
        绕了一大圈，今年我把自己写进了游戏里。<br>
        <a :href="essayUrl" target="_blank" rel="noopener noreferrer">《{{ essay }}》</a>，写于 2020 年。
      </p>
      <a class="save" :href="together" download="云游记-2026.webp">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 16v4h14v-4M12 3v12m-5-5 5 5 5-5" /></svg>
        保存合影
      </a>
    </section>
    <section class="entries">
      <h3>这一年，接着写</h3>
      <ol>
        <li v-for="entry in yearbook" :key="entry.name">
          <div class="row">
            <span class="month">{{ entry.month }} 月</span>
            <a :href="entry.href" target="_blank" rel="noopener noreferrer">
              <img :src="marks[entry.mark]" alt="">
              {{ entry.name }}
              <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m4 12 8-8M5 4h7v7" /></svg>
            </a>
            <button type="button" :aria-label="`走到 ${entry.name} 这一站`" @click="$emit('visit', entry.x)">
              去这一站 <span>→</span>
            </button>
          </div>
          <p>{{ entry.text }}</p>
        </li>
      </ol>
      <small>小云原设 Ai_Floverse · YunYouJun · Q5 3D 改编 · <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/deed.zh" target="_blank" rel="noopener noreferrer">CC BY-NC-SA 4.0</a></small>
    </section>
  </article>
</template>

<style scoped>
.journal {
  --ink: #203f59;
  --blue: #286bb3;
  --paper: #fffcf4;
  --hand: 'Kaiti SC', 'STKaiti', 'KaiTi', serif;
  display: grid;
  grid-template-columns: 0.94fr 1.06fr;
  line-height: 1.58;
  font-size: clamp(14px, 1.62vmin, 17px);
  text-align: left;
  color: var(--ink);
  background: var(--paper);
}

section {
  padding: clamp(26px, 4.1vmin, 54px);
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}

.cover {
  background:
    linear-gradient(270deg, #7355381c, transparent 6%),
    repeating-linear-gradient(0deg, transparent 0 29px, #5c91af1a 29px 30px);
  border-right: 1px solid #97704b36;
}

h2,
h3,
figure,
ol,
p {
  margin: 0;
}

h2,
h3 {
  font-family: var(--hand);
  font-weight: 700;
  line-height: 1.2;
  color: var(--ink);
}

h2 {
  font-size: 2em;
}

em {
  font:
    italic 700 1.21em Georgia,
    serif;
  color: var(--blue);
  letter-spacing: -0.04em;
}

figure {
  position: relative;
  margin: 1.8em 0 1.45em;
  padding: 0.6em 0.6em 0.4em;
  transform: rotate(-2.4deg);
  background: #fff;
  box-shadow: 0 3px 13px #69472b30;
}

figure::before {
  content: '';
  position: absolute;
  left: 36%;
  top: -0.6em;
  width: 28%;
  height: 1.55em;
  background: #f8dda0bc;
  transform: rotate(4deg);
}

figcaption {
  text-align: center;
  margin-top: 0.43em;
  color: #345c7b;
  font: 1.03em var(--hand);
  letter-spacing: 0.07em;
}

.note {
  font: 1.12em/1.72 var(--hand);
  color: var(--ink);
  text-wrap: pretty;
}

.note a {
  color: var(--blue);
}

a {
  text-decoration: none;
  color: inherit;
}

.save,
.row,
.row a {
  display: flex;
  align-items: center;
  gap: 0.41em;
}

.save {
  width: fit-content;
  margin-top: 1em;
  font-size: 0.9em;
  color: var(--blue);
}

.save svg {
  width: 1.1em;
}

.entries {
  background: linear-gradient(90deg, #73553810, transparent 5%);
  gap: 1em;
}

h3 {
  font-size: 1.6em;
  padding-top: 0.41em;
}

ol {
  list-style: none;
  padding: 0;
}

li {
  border-top: 1px dashed #c7d0d3;
  padding: 0.94em 0;
}

li p {
  margin: 0.32em 0 0;
  color: #435b6b;
}

.row img {
  width: 1.42em;
  aspect-ratio: 1;
  border-radius: 0.27em;
  object-fit: contain;
}

.row a {
  font-size: 1.12em;
  font-weight: 700;
}

.row svg {
  width: 0.79em;
  color: #5e8fb3;
}

.month {
  font:
    italic 700 1.06em Georgia,
    serif;
  color: var(--blue);
  margin-right: 0.42em;
  white-space: nowrap;
}

.journal button {
  background: transparent;
  color: var(--blue);
  margin: 0;
  width: auto;
  padding: 0.48em;
  font-size: 0.85em;
}

.row button {
  margin-left: auto;
  margin-right: -0.5em;
  min-height: 34px;
  white-space: nowrap;
}

.pin {
  position: sticky;
  top: 0;
  height: 0;
  z-index: 1;
}

.pin .close {
  position: absolute;
  top: 1em;
  right: 1em;
  width: 36px;
  background: #e8f1f7;
  padding: 7px;
  margin: 0;
  color: #286bb3;
  border-radius: 50%;
  box-shadow: 0 2px 6px #355d7c1a;
}

.row button:hover,
a:hover {
  text-decoration: underline;
  text-underline-offset: 0.2em;
}

small {
  font-size: max(11px, 0.75em);
  line-height: 1.6;
  color: #5a707f;
}

small a {
  white-space: nowrap;
}

@media (min-width: 761px) and (min-height: 521px) and (max-height: 670px) {
  section {
    padding: 19px 23px;
  }

  figure {
    margin-block: 1em;
  }

  li {
    padding: 0.62em 0;
  }
}

@media (min-width: 640px) and (max-height: 520px) {
  .journal {
    grid-template-columns: 0.83fr 1.17fr;
    font-size: 12px;
  }

  .entries {
    gap: 0.32em;
    padding-right: 34px;
  }

  .cover {
    padding: 10px 14px;
  }

  section {
    padding: 12px 18px;
  }

  h2 {
    font-size: 1.5em;
  }

  h3 {
    font-size: 1.38em;
    padding-top: 0;
  }

  figure {
    width: min(100%, 55vh);
    margin: 0.8em auto;
    padding: 0.4em;
  }

  li {
    padding: 0.19em 0;
  }

  li p {
    margin-top: 0;
  }

  .note {
    font-size: 1em;
    text-wrap: balance;
  }

  .row button {
    min-height: 30px;
    font-size: 1em;
  }

  .save {
    margin-top: 0.43em;
    font-size: 1em;
  }

  .pin .close {
    top: 5px;
    right: 5px;
    width: 29px;
    padding: 5px;
  }
}

@media (max-width: 639px), (max-width: 760px) and (min-height: 521px) {
  .journal {
    display: block;
  }
  .cover {
    padding-bottom: 20px;
    border-right: 0;
    background: repeating-linear-gradient(0deg, transparent 0 29px, #5c91af1a 29px 30px);
  }
  .entries {
    background: none;
    padding-top: 8px;
  }
  .note {
    font-size: 1.04em;
  }
  h2 {
    font-size: 1.67em;
  }
  .month {
    margin-right: 0.1em;
  }
  .row a {
    font-size: 1em;
  }
  section {
    padding: 22px 19px;
  }
}
</style>
