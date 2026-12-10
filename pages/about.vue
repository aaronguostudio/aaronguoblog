<script setup lang="ts">
import { socialLinks } from '~/data'

const { t } = useI18n()
const localePath = useLocalePath()
const stages = [
  { key: 'build', path: '/build', image: '/about/family-overlook.webp' },
  { key: 'think', path: '/blogs', image: '/blogs-img/2026-06-20-ai-os-cover.webp' },
  { key: 'play', path: '/videos', image: '/about/after-practice.webp' },
] as const
const stageIndex = ref(0)
const stage = computed(() => stages[stageIndex.value])
const ways = [
  { key: 'build', path: '/build' },
  { key: 'write', path: '/blogs' },
  { key: 'play', path: '/videos' },
  { key: 'live', path: '/notes' },
]
const profiles = [
  { name: 'LinkedIn', url: socialLinks.linkedinLink },
  { name: 'GitHub', url: socialLinks.githubLink },
  { name: 'X', url: socialLinks.twitterLink },
  { name: 'YouTube', url: socialLinks.youtubeLink },
]
usePortfolioIdentity('about')
useSectionSeo(
  () => t('about.title'),
  () => t('about.description'),
  stages[0].image.replace(/\.webp$/, '-social.jpg'),
)
</script>

<template>
  <main class="folio-page about-page">
    <header id="person" class="folio-page-head about-heading">
      <div>
        <p class="folio-meta">{{ t('navigation.about') }}</p>
        <h1 class="folio-title">Aaron <em>Guo</em></h1>
      </div>
      <p class="folio-deck">{{ t('about.bio1') }}</p>
    </header>
    <section class="about-portrait" aria-labelledby="about-stage-heading">
      <div class="about-stage-art">
        <img
          :src="stage.image"
          :alt="t('about.stages.' + stage.key + '.imageAlt')"
          width="1350"
          height="900"
          fetchpriority="high"
        />
      </div>
      <div class="about-stage-copy">
        <div class="about-index" role="group" :aria-label="t('about.title')">
          <button
            v-for="(item, i) in stages"
            :key="item.key"
            type="button"
            :aria-pressed="stageIndex === i"
            aria-controls="about-stage-heading"
            @click="stageIndex = i"
          >
            {{ t('about.stages.' + item.key + '.label') }}
          </button>
        </div>
        <div aria-live="polite">
          <h2 id="about-stage-heading">{{ t('about.stages.' + stage.key + '.title') }}</h2>
          <p>{{ t('about.stages.' + stage.key + '.description') }}</p>
          <NuxtLink class="folio-text-link" :to="localePath(stage.path)"
            >{{ t('about.stages.' + stage.key + '.cta') }}
            <span aria-hidden="true">↗</span></NuxtLink
          >
        </div>
      </div>
    </section>
    <section class="about-chapter">
      <div>
        <h2 class="folio-section-title">{{ t('about.ways.title') }}</h2>
        <p class="folio-deck">{{ t('about.ways.intro') }}</p>
      </div>
      <div class="about-ways">
        <NuxtLink v-for="way in ways" :key="way.key" :to="localePath(way.path)">
          <h3>{{ t('about.ways.' + way.key + '.title') }} <span aria-hidden="true">↗</span></h3>
          <p>{{ t('about.ways.' + way.key + '.description') }}</p>
        </NuxtLink>
      </div>
    </section>
    <section class="about-pull">
      <blockquote>{{ t('about.humanFirst.quote') }}</blockquote>
      <p>{{ t('about.humanFirst.description') }}</p>
    </section>
    <section class="about-chapter">
      <h2 class="folio-section-title">{{ t('about.now.title') }}</h2>
      <div class="about-ways">
        <article v-for="key in ['building', 'writing', 'makingRoom']" :key="key">
          <h3>{{ t('about.now.' + key + '.title') }}</h3>
          <p>{{ t('about.now.' + key + '.description') }}</p>
        </article>
      </div>
    </section>
    <section class="about-chapter">
      <h2 class="folio-section-title">{{ t('about.road.title') }}</h2>
      <div class="folio-prose">
        <img
          class="about-road"
          src="/blogs-img/2026-06-20-ai-os-cover.webp"
          loading="lazy"
          alt=""
          width="2048"
          height="1152"
        />
        <p>{{ t('about.road.body1') }}</p>
        <p>{{ t('about.road.body2') }}</p>
        <NuxtLink class="folio-text-link" :to="localePath('/blogs')"
          >{{ t('about.road.cta') }} ↗</NuxtLink
        >
      </div>
    </section>
    <section class="about-chapter">
      <div>
        <h2 class="folio-section-title">{{ t('about.connect.title') }}</h2>
        <p class="folio-deck">{{ t('about.connect.description') }}</p>
      </div>
      <div class="about-social">
        <a
          v-for="profile in profiles"
          :key="profile.name"
          :href="profile.url"
          target="_blank"
          rel="noopener noreferrer"
          data-rybbit-event="outbound_click"
          :data-rybbit-prop-platform="profile.name"
          data-rybbit-prop-location="about"
          >{{ profile.name }} ↗</a
        ><NuxtLink :to="localePath('/notes')">{{ t('about.connect.notesCta') }} →</NuxtLink>
      </div>
    </section>
  </main>
</template>

<style scoped>
.about-heading,
.about-chapter {
  display: grid;
  grid-template-columns: minmax(0, 0.85fr) minmax(0, 1.15fr);
  gap: clamp(2rem, 6vw, 6rem);
}
.about-heading {
  align-items: end;
}
.about-heading .folio-title {
  margin-top: 0.5rem;
}
.about-heading em {
  font-family: Georgia, serif;
  font-weight: 450;
}
.about-heading .folio-deck {
  font-size: clamp(1.02rem, 1.6vw, 1.27rem);
  max-width: 47ch;
}
.about-portrait {
  display: grid;
  grid-template-columns: minmax(0, 1.3fr) minmax(0, 0.7fr);
  gap: clamp(1.6rem, 4vw, 4rem);
  align-items: center;
  padding-block: 2rem clamp(3rem, 5vw, 5rem);
}
.about-stage-art {
  overflow: hidden;
  border-radius: 0.5rem;
  background: var(--folio-wash);
  aspect-ratio: 3 / 2;
}
.about-stage-art img {
  height: 100%;
  width: 100%;
  object-fit: cover;
}
.about-stage-copy h2 {
  font-size: clamp(1.65rem, 3.3vw, 2.8rem);
  font-weight: 580;
  line-height: 1.16;
  letter-spacing: -0.045em;
  text-wrap: balance;
}
.about-stage-copy p,
.about-ways p,
.about-pull p {
  color: var(--folio-soft);
  line-height: 1.7;
  margin-top: 0.7rem;
}
.about-stage-copy a,
.about-chapter .folio-text-link {
  margin-top: 1.3rem;
  font-size: 0.88rem;
}
.about-index {
  display: flex;
  gap: 1.2rem;
  margin-bottom: 1.5rem;
}
.about-index button {
  padding-block: 0.55rem;
  border-bottom: 1px solid transparent;
  color: var(--folio-soft);
  font-size: 0.78rem;
  letter-spacing: 0.025em;
}
.about-index button[aria-pressed='true'] {
  border-color: currentColor;
  color: var(--folio-ink);
}
.about-chapter,
.about-pull {
  padding-block: clamp(2.25rem, 5vw, 4.5rem);
  border-top: 1px solid var(--folio-rule);
}
.about-ways > * {
  display: block;
  padding-block: 1rem;
  border-top: 1px solid var(--folio-rule);
}
.about-ways > :first-child {
  padding-top: 0;
  border: 0;
}
.about-ways h3 {
  font-size: 1.14rem;
  font-weight: 600;
  letter-spacing: -0.025em;
}
.about-ways h3 span {
  float: right;
  color: var(--folio-soft);
  font-size: 0.9rem;
}
.about-ways a:hover h3,
.about-social a:hover {
  color: var(--folio-highlight);
}
.about-ways p {
  font-size: 0.95rem;
  margin-top: 0.25rem;
}
.about-pull {
  display: grid;
  grid-template-columns: minmax(0, 1.4fr) minmax(0, 0.6fr);
  gap: 4rem;
  align-items: center;
}
.about-pull blockquote {
  max-width: 24ch;
  font:
    italic 400 clamp(1.8rem, 3.65vw, 3.25rem) / 1.18 Georgia,
    serif;
  letter-spacing: -0.045em;
}
:lang(zh) .about-pull blockquote {
  font-family: 'Songti SC', 'STSong', serif;
  font-style: normal;
  line-height: 1.5;
}
.about-prose,
.about-social {
  min-width: 0;
}
.about-road {
  width: 100%;
  border-radius: 0.4rem;
  margin-bottom: 1.25rem;
}
.about-social {
  display: flex;
  align-content: flex-start;
  gap: 1rem 1.4rem;
  flex-wrap: wrap;
  font-size: 0.95rem;
}
.about-social a {
  text-decoration: underline;
  text-underline-offset: 0.22em;
}
@media (max-width: 720px) {
  .about-heading,
  .about-portrait,
  .about-chapter,
  .about-pull {
    grid-template-columns: 1fr;
    gap: 1.35rem;
  }
  .about-heading .folio-deck {
    margin-top: 0;
  }
  .about-index {
    margin-bottom: 1.1rem;
  }
}
</style>
