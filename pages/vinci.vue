<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { seoData } from '~/data'
import { serializeJsonLd } from '~/utils/article-schema'

definePageMeta({
  name: 'build-vinci',
  path: '/build/vinci',
})

const { t } = useI18n()
const localePath = useLocalePath()
const assetPath = '/projects/vinci'

const screens = [
  { key: 'workspace', file: 'workspace.webp', width: 2560, height: 1460 },
  { key: 'connections', file: 'connections.webp', width: 1616, height: 1150 },
  { key: 'automations', file: 'automations.webp', width: 2240, height: 1188 },
] as const

useSectionSeo(
  () => 'Vinci',
  () => t('vinciCase.seoDescription'),
)
const image = new URL(assetPath + '/cover.webp', seoData.mySite).href
const socialImage = new URL(assetPath + '/cover-social.jpg', seoData.mySite).href
const url = new URL(localePath('/build/vinci'), seoData.mySite).href
useSeoMeta({
  ogImage: socialImage,
  twitterImage: socialImage,
})
useHead(() => ({
  script: [
    {
      key: 'vinci-software',
      type: 'application/ld+json',
      textContent: serializeJsonLd({
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        '@id': new URL('/build/vinci#software', seoData.mySite).href,
        name: 'Vinci',
        operatingSystem: 'macOS',
        url,
        image,
        description: t('vinciCase.seoDescription'),
        author: {
          '@type': 'Person',
          '@id': new URL('/about#person', seoData.mySite).href,
          name: 'Aaron Guo',
        },
      }),
    },
  ],
}))
</script>

<template>
  <main class="folio-page vinci-page">
    <header class="vinci-hero">
      <div class="vinci-shell">
        <div class="vinci-masthead">
          <NuxtLink :to="localePath('/build')" class="vinci-back">
            <Icon name="heroicons:arrow-left" class="h-4 w-4" aria-hidden="true" />
            {{ t('vinciCase.back') }}
          </NuxtLink>
        </div>

        <div class="vinci-lead">
          <div>
            <h1 class="folio-title">Vinci</h1>
            <p class="vinci-tagline">
              {{ t('vinciCase.category') }}<br />{{ t('vinciCase.purpose') }}
            </p>
            <p class="folio-deck">{{ t('vinciCase.description') }}</p>
            <p class="folio-meta mt-5">{{ t('vinciCase.status') }}</p>
          </div>
          <NuxtImg
            src="/portfolio/vinci.webp"
            sizes="427:90vw 768:590px"
            alt=""
            class="vinci-portrait"
            width="1120"
            height="700"
            fetchpriority="high"
          />
        </div>
        <figure class="vinci-cover">
          <div class="vinci-screens">
            <a
              v-for="screen in screens"
              :key="screen.key"
              :href="`${assetPath}/${screen.file}`"
              :aria-label="
                t('vinciCase.openScreen', { screen: t(`vinciCase.screens.${screen.key}.label`) })
              "
              :class="`vinci-screen--${screen.key}`"
              class="vinci-screen"
              target="_blank"
              rel="noopener noreferrer"
            >
              <span class="vinci-frame">
                <NuxtImg
                  :src="`${assetPath}/${screen.file}`"
                  :sizes="screen.key === 'workspace' ? '427:90vw 768:768px' : '370px'"
                  :alt="t(`vinciCase.screens.${screen.key}.alt`)"
                  :width="screen.width"
                  :height="screen.height"
                  :fetchpriority="screen.key === 'workspace' ? 'high' : undefined"
                  decoding="async"
                />
              </span>
              <span class="vinci-screen-caption">
                {{ t(`vinciCase.screens.${screen.key}.label`) }}
                <Icon name="heroicons:arrow-up-right" class="h-4 w-4" aria-hidden="true" />
              </span>
            </a>
          </div>
          <figcaption class="vinci-caption">
            <img :src="`${assetPath}/avatar.webp`" alt="" width="28" height="28" />
            {{ t('vinciCase.sampleCaption') }}
          </figcaption>
        </figure>
      </div>
    </header>

    <section class="vinci-shell py-12 sm:py-16" aria-labelledby="vinci-workflow-title">
      <div class="vinci-workflow-intro">
        <h2 id="vinci-workflow-title" class="text-3xl font-semibold tracking-tight sm:text-5xl">
          {{ t('vinciCase.workflowTitle') }}
        </h2>
        <p class="max-w-prose text-muted-foreground">{{ t('vinciCase.workflowDescription') }}</p>
      </div>
      <div class="vinci-workflow-grid">
        <figure class="min-w-0">
          <figcaption>
            <h3 class="text-xl font-semibold">{{ t('vinciCase.reviewTitle') }}</h3>
            <p class="mt-2 text-muted-foreground">{{ t('vinciCase.reviewDescription') }}</p>
          </figcaption>
          <a
            :href="`${assetPath}/run-consent.webp`"
            class="vinci-detail-image"
            :aria-label="t('vinciCase.openScreen', { screen: t('vinciCase.reviewTitle') })"
            target="_blank"
            rel="noopener noreferrer"
          >
            <NuxtImg
              :src="`${assetPath}/run-consent.webp`"
              sizes="427:90vw 768:640px"
              :alt="t('vinciCase.reviewImageAlt')"
              width="1292"
              height="1004"
              loading="lazy"
              decoding="async"
            />
          </a>
        </figure>
        <div class="min-w-0">
          <figure>
            <figcaption>
              <h3 class="text-xl font-semibold">{{ t('vinciCase.resultTitle') }}</h3>
              <p class="mt-2 text-muted-foreground">{{ t('vinciCase.resultDescription') }}</p>
            </figcaption>
            <a
              :href="`${assetPath}/run-result.webp`"
              class="vinci-detail-image"
              :aria-label="t('vinciCase.openScreen', { screen: t('vinciCase.resultTitle') })"
              target="_blank"
              rel="noopener noreferrer"
            >
              <NuxtImg
                :src="`${assetPath}/run-result.webp`"
                sizes="427:90vw 768:768px"
                :alt="t('vinciCase.resultImageAlt')"
                width="1836"
                height="482"
                loading="lazy"
                decoding="async"
              />
            </a>
          </figure>
          <section class="mt-7 border-t border-border pt-5" aria-labelledby="vinci-decision-title">
            <h3 id="vinci-decision-title" class="text-xl font-semibold">
              {{ t('vinciCase.decisionTitle') }}
            </h3>
            <p class="mt-2 max-w-prose text-muted-foreground">{{ t('vinciCase.decision') }}</p>
          </section>
        </div>
      </div>
      <section
        id="feed-replay"
        class="vinci-field mt-10 border-t border-border pt-7 sm:mt-14"
        aria-labelledby="vinci-field-title"
      >
        <div>
          <p class="folio-meta">
            <time datetime="2026-12-08">{{ t('vinciCase.fieldDate') }}</time>
          </p>
          <h2
            id="vinci-field-title"
            class="mt-2 text-balance text-2xl font-semibold tracking-tight sm:text-4xl"
          >
            {{ t('vinciCase.fieldTitle') }}
          </h2>
        </div>
        <div class="max-w-prose space-y-3 leading-relaxed">
          <p>{{ t('vinciCase.fieldInput') }}</p>
          <p>{{ t('vinciCase.fieldResult') }}</p>
          <p>{{ t('vinciCase.fieldReplay') }}</p>
          <NuxtLink
            :to="localePath('/blogs/making-got-cheap-attention-did-not')"
            class="inline-flex items-center gap-1.5 underline underline-offset-4"
          >
            {{ t('vinciCase.fieldSource') }}
            <Icon name="heroicons:arrow-right" class="h-4 w-4" aria-hidden="true" />
          </NuxtLink>
        </div>
      </section>
      <footer class="mt-10 flex flex-wrap gap-x-7 gap-y-3 border-t border-border pt-6 text-sm">
        <NuxtLink :to="localePath('/about')" class="underline-offset-4 hover:underline">
          {{ t('vinciCase.about') }}
        </NuxtLink>
        <a
          href="https://vinciat.com/"
          class="inline-flex items-center gap-1.5 underline-offset-4 hover:underline"
          target="_blank"
          rel="noopener noreferrer"
        >
          Vinci by AT Studio
          <Icon name="heroicons:arrow-up-right" class="h-3.5 w-3.5" aria-hidden="true" />
        </a>
      </footer>
    </section>
  </main>
</template>

<style scoped>
.vinci-hero {
  padding-block: clamp(2rem, 4vw, 3.5rem) 1rem;
}

.vinci-masthead {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
}

.vinci-back {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  padding-block: 0.375rem;
  color: var(--folio-soft);
  font-size: 0.875rem;
}

.vinci-back:hover {
  text-decoration: underline;
  text-underline-offset: 0.25em;
}

.vinci-back:focus-visible,
.vinci-screen:focus-visible,
.vinci-detail-image:focus-visible {
  outline: 2px solid #7ca78d;
  outline-offset: 4px;
}

.vinci-lead {
  display: grid;
  grid-template-columns: minmax(0, 0.85fr) minmax(0, 1.15fr);
  align-items: center;
  gap: clamp(1.5rem, 5vw, 4rem);
  margin-block: 1.5rem 2.5rem;
}
.vinci-tagline {
  font-size: clamp(1.2rem, 1.8vw, 1.55rem);
  line-height: 1.32;
  margin-top: 0.9rem;
  letter-spacing: -0.035em;
}
.vinci-portrait {
  width: 100%;
  aspect-ratio: 1.6;
  object-fit: cover;
  border-radius: 0.5rem;
}
@media (max-width: 720px) {
  .vinci-lead {
    grid-template-columns: 1fr;
  }
}
.vinci-cover {
  padding: clamp(0.875rem, min(2.15vw, 3svh), 1.875rem) clamp(0.875rem, 2.65vw, 2.25rem) 0.875rem;
  border: 1px solid #a3c8ae4d;
  border-radius: 1rem;
  background:
    radial-gradient(ellipse at 78% 86%, #548b72 0%, #335b4a 32%, #263d34 59%, transparent 82%),
    linear-gradient(120deg, #202e29 0%, #1b2622 54%, #16231f 100%);
}

.vinci-screens {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  align-items: start;
  gap: clamp(0.625rem, 1.2vw, 1rem);
}

.vinci-screen {
  display: block;
  min-width: 0;
  color: #f1f8f2;
  border-radius: 0.625rem;
}

.vinci-screen--workspace {
  grid-column: 1 / -1;
}

.vinci-frame {
  display: block;
  overflow: hidden;
  border: 1px solid #e0eee3be;
  border-radius: 0.625rem;
  background: #fbfcfb;
  box-shadow: 0 12px 28px -6px #071b13a8;
}

.vinci-frame img,
.vinci-detail-image img {
  display: block;
  width: 100%;
  height: auto;
}

.vinci-screen:not(.vinci-screen--workspace) .vinci-frame {
  aspect-ratio: 1.85;
}

.vinci-screen:not(.vinci-screen--workspace) img {
  height: 100%;
  object-fit: cover;
  object-position: left top;
}

.vinci-screen-caption,
.vinci-caption {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.8125rem;
}

.vinci-screen-caption {
  padding: 0.5rem 0.125rem 0;
  font-weight: 600;
}

.vinci-screen--workspace .vinci-screen-caption {
  justify-content: flex-start;
}

.vinci-screen:hover .vinci-screen-caption {
  text-decoration: underline;
  text-underline-offset: 0.16em;
}

.vinci-caption {
  justify-content: flex-start;
  gap: 0.5rem;
  margin-top: 0.875rem;
  color: #d5e7dc;
}

.vinci-caption img {
  width: 28px;
  height: 28px;
  object-fit: contain;
}

.vinci-field,
.vinci-workflow-intro,
.vinci-workflow-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1.25rem 2rem;
}

.vinci-workflow-intro {
  align-items: end;
  padding-bottom: 1.5rem;
  border-bottom: 1px solid var(--border);
}

.vinci-workflow-grid {
  padding-top: 1.5rem;
}

.vinci-detail-image {
  display: block;
  overflow: hidden;
  margin-top: 1rem;
  border: 1px solid var(--border);
  border-radius: 0.5rem;
}

@media (min-width: 900px) {
  .vinci-screens {
    grid-template-columns: minmax(0, 3fr) repeat(2, minmax(0, 2fr));
  }

  .vinci-screen--workspace {
    grid-row: 1;
    width: 76%;
    margin-bottom: clamp(2.5rem, 4svh, 3.75rem);
  }

  .vinci-screen--connections,
  .vinci-screen--automations {
    grid-row: 1;
    z-index: 1;
    align-self: end;
  }

  .vinci-screen--connections {
    grid-column: 2;
  }

  .vinci-screen--automations {
    grid-column: 3;
  }
}

@media (max-width: 820px) {
  .vinci-field,
  .vinci-workflow-intro,
  .vinci-workflow-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
