<script setup lang="ts">
import { seoData, socialLinks } from '~/data'

const { t } = useI18n()
const localePath = useLocalePath()
const outLabel = computed(() => `(${t('navigation.opensInNewTab')})`)
const stages = [
  { key: 'build', path: '/build', image: '/about/family-overlook.webp' },
  { key: 'think', path: '/blogs', image: '/blogs-img/2026-06-20-ai-os-cover.webp' },
  { key: 'play', path: '/videos', image: '/about/after-practice.webp' },
] as const
const attention = ['building', 'writing', 'makingRoom'] as const
usePortfolioIdentity('about')
useSectionSeo(
  () => t('about.title'),
  () => t('about.description'),
  stages[0].image.replace(/\.webp$/, '-social.jpg'),
)
</script>

<template>
  <main class="folio-page about-page">
    <header id="person" class="about-intro">
      <h1 class="about-name">Aaron Guo</h1>
      <p class="about-lead">{{ t('about.bio1') }}</p>
      <p class="about-text">{{ t('about.bio2') }}</p>
    </header>

    <div class="about-stages">
      <section
        v-for="(stage, index) in stages"
        :key="stage.key"
        class="about-stage"
        :aria-labelledby="'about-' + stage.key + '-title'"
      >
        <NuxtImg
          :src="stage.image"
          sizes="370px"
          :alt="t('about.stages.' + stage.key + '.imageAlt')"
          width="1350"
          height="900"
          :loading="index === 0 ? 'eager' : 'lazy'"
          :fetchpriority="index === 0 ? 'high' : undefined"
          decoding="async"
        />
        <p class="about-label">{{ t('about.stages.' + stage.key + '.label') }}</p>
        <h2 :id="'about-' + stage.key + '-title'">
          {{ t('about.stages.' + stage.key + '.title') }}
        </h2>
        <p class="about-note">{{ t('about.stages.' + stage.key + '.description') }}</p>
        <NuxtLink class="about-link" :to="localePath(stage.path)">{{
          t('about.stages.' + stage.key + '.cta')
        }}</NuxtLink>
      </section>
    </div>

    <section class="about-section about-quote">
      <blockquote>
        <p>{{ t('about.humanFirst.quote') }}</p>
      </blockquote>
      <p class="about-text">{{ t('about.humanFirst.description') }}</p>
    </section>

    <section class="about-section" aria-labelledby="about-now-title">
      <h2 id="about-now-title" class="folio-section-title">{{ t('about.now.title') }}</h2>
      <div class="about-now">
        <div v-for="key in attention" :key="key">
          <h3>{{ t('about.now.' + key + '.title') }}</h3>
          <p class="about-note">{{ t('about.now.' + key + '.description') }}</p>
        </div>
      </div>
    </section>

    <section class="about-section about-connect" aria-labelledby="about-connect-title">
      <div class="about-connect-copy">
        <h2 id="about-connect-title" class="folio-section-title">
          {{ t('about.connect.title') }}
        </h2>
        <p class="about-text">{{ t('about.connect.description') }}</p>
      </div>
      <div class="about-actions">
        <a
          class="folio-button"
          :href="'mailto:' + seoData.mailAddress"
          data-rybbit-event="contact_click"
          data-rybbit-prop-location="about"
          >{{ t('about.connect.email') }}</a
        >
        <a
          class="about-out"
          :href="socialLinks.linkedinLink"
          target="_blank"
          rel="noopener noreferrer"
          data-rybbit-event="outbound_click"
          data-rybbit-prop-platform="LinkedIn"
          data-rybbit-prop-location="about"
          >LinkedIn<MainExternalMark class="about-out-mark" :size="10" :label="outLabel"
        /></a>
      </div>
    </section>
  </main>
</template>

<style scoped>
.about-out-mark {
  flex: none;
  margin-left: 0.25rem;
}

.about-intro {
  padding-top: 4.5rem;
}

/* The name is the signature: Newsreader italic, as in the header. */
.about-name {
  color: var(--folio-ink);
  font-family: var(--folio-serif);
  font-size: var(--folio-fs-article);
  font-style: italic;
  font-weight: 500;
  font-optical-sizing: auto;
  line-height: 1.1;
  letter-spacing: var(--folio-track-card);
}

.about-lead {
  max-width: 42.5rem;
  margin-top: 1.25rem;
  color: var(--folio-ink);
  font-size: var(--folio-fs-card);
  line-height: 1.5;
}

.about-text {
  max-width: 42.5rem;
  margin-top: 1rem;
  color: var(--folio-body);
  font-size: var(--folio-fs-list);
  line-height: 1.65;
}

.about-stages {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(18.75rem, 100%), 1fr));
  gap: 3rem 2rem;
  margin-top: 4.5rem;
}

.about-stage {
  min-width: 0;
}

.about-stage img {
  display: block;
  width: 100%;
  height: auto;
  aspect-ratio: 3 / 2;
  border-radius: var(--folio-radius-m);
  object-fit: cover;
  background: var(--folio-surface);
}

.about-label {
  margin-top: 1.25rem;
  color: var(--folio-soft);
  font-size: var(--folio-fs-meta);
  line-height: 1.5;
  letter-spacing: var(--folio-track-meta);
}

.about-stage h2 {
  margin-top: 0.25rem;
  text-wrap: balance;
  color: var(--folio-ink);
  font-size: var(--folio-fs-card);
  font-weight: 600;
  line-height: 1.3;
  letter-spacing: var(--folio-track-card);
}

.about-note {
  margin-top: 0.5rem;
  color: var(--folio-soft);
  font-size: var(--folio-fs-ui);
  line-height: 1.6;
}

/* Internal links carry an underline, never an arrow. */
.about-link {
  display: inline-flex;
  align-items: center;
  min-height: 2.75rem;
  color: var(--folio-body);
  font-size: var(--folio-fs-ui);
  text-decoration: underline;
  text-decoration-color: color-mix(in srgb, var(--folio-soft) 55%, var(--folio-bg));
  text-decoration-thickness: 1px;
  text-underline-offset: 0.25em;
}

.about-link:hover {
  color: var(--folio-ink);
  text-decoration-color: currentColor;
}

.about-section {
  margin-top: 6rem;
  padding-top: 2.5rem;
  border-top: 1px solid var(--folio-rule);
}

.about-quote blockquote {
  max-width: 47.5rem;
}

.about-quote blockquote p {
  color: var(--folio-ink);
  font-size: var(--folio-fs-h2);
  font-weight: 600;
  line-height: 1.3;
  letter-spacing: var(--folio-track-h2);
  text-wrap: balance;
}

.about-now {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(16.25rem, 100%), 1fr));
  gap: 1.5rem 2rem;
  margin-top: 1.5rem;
}

.about-now h3 {
  color: var(--folio-ink);
  font-size: var(--folio-fs-list);
  font-weight: 600;
  line-height: 1.5;
}

.about-now .about-note {
  margin-top: 0.375rem;
}

.about-connect {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 1.5rem 2.5rem;
}

.about-connect-copy {
  max-width: 40rem;
}

.about-connect-copy .about-text {
  margin-top: 0.75rem;
}

.about-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem 1.5rem;
}

.about-out {
  display: inline-flex;
  align-items: center;
  min-height: 2.75rem;
  color: var(--folio-body);
  font-size: var(--folio-fs-ui);
  text-decoration: none;
}

.about-out:hover {
  color: var(--folio-ink);
  text-decoration: underline;
  text-decoration-thickness: 1px;
  text-underline-offset: 0.25em;
}

.about-link:focus-visible,
.about-out:focus-visible {
  outline: 2px solid var(--folio-highlight);
  outline-offset: 2px;
  border-radius: var(--folio-radius-s);
}

:lang(zh) :is(.about-stage h2, .about-quote blockquote p, .about-now h3) {
  line-height: 1.35;
  word-break: auto-phrase;
}

:lang(zh) :is(.about-lead, .about-text, .about-note) {
  line-height: 1.9;
}

@media (max-width: 640px) {
  .about-intro {
    padding-top: 2.5rem;
  }

  .about-name {
    font-size: var(--folio-fs-hero);
  }

  .about-lead {
    font-size: var(--folio-fs-list);
  }

  .about-stages {
    margin-top: 3rem;
    row-gap: 2.5rem;
  }

  .about-section {
    margin-top: 3.5rem;
    padding-top: 2rem;
  }

  .about-quote blockquote p {
    font-size: var(--folio-fs-featured);
  }
}
</style>
