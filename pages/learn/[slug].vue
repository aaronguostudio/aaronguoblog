<script setup lang="ts">
import { defineAsyncComponent, type Component } from 'vue'
import type { LearnContentItem } from '~/utils/learn'
import { getLearnSlug } from '~/utils/learn'
import { useSeo } from '~/utils/seo'
import { useArticleJsonLd } from '~/utils/article-schema'

definePageMeta({ name: 'learn-concept' })

const route = useRoute()
const { locale, t } = useI18n()
const localePath = useLocalePath()
const collection = computed(() => (locale.value === 'zh' ? 'learnZh' : 'learnEn'))
const normalizedRoutePath = computed(() => route.path.replace(/\/+$/, '') || '/')

const { data: rawConcept } = await useAsyncData(
  `learn-concept-${normalizedRoutePath.value}`,
  () =>
    queryCollection(collection.value as 'learnEn' | 'learnZh')
      .path(normalizedRoutePath.value)
      .first(),
  { watch: [normalizedRoutePath] },
)

if (
  !rawConcept.value ||
  (process.env.NODE_ENV === 'production' && rawConcept.value.published !== true)
) {
  throw createError({ statusCode: 404, statusMessage: 'Concept not found' })
}

const concept = computed(() => rawConcept.value as unknown as LearnContentItem)
const conceptSlug = computed(() => getLearnSlug(normalizedRoutePath.value))
const formattedDate = computed(() =>
  new Intl.DateTimeFormat(locale.value === 'zh' ? 'zh-CN' : 'en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(new Date(`${concept.value.updated}T12:00:00`)),
)

interface VisualModule {
  default: Component
}

const visualModules = import.meta.glob<VisualModule>('../../components/learn/concepts/*.vue')
const visualComponent = computed(() => {
  const interaction = concept.value.interaction?.trim()
  if (!interaction) return undefined

  const loader = visualModules[`../../components/learn/concepts/${interaction}.vue`]
  if (!loader) return undefined

  return defineAsyncComponent(async () => (await loader()).default)
})

// Search and share text: frontmatter `seo.description`; the page deck keeps the one-line definition.
const seoDescription = computed(
  () => rawConcept.value?.seo?.description || concept.value.description,
)

useSeo({
  title: concept.value.title,
  description: seoDescription.value,
  url: normalizedRoutePath.value,
  type: 'article',
  publishedTime: `${concept.value.date}T00:00:00.000Z`,
  modifiedTime: `${concept.value.updated}T00:00:00.000Z`,
  tags: concept.value.tags || [],
  locale: locale.value === 'zh' ? 'zh_CN' : 'en_US',
  image: concept.value.socialImage || '/social/aaron-guo-midnight-v1.jpg',
  imageAlt: concept.value.socialImageAlt || concept.value.title,
})

useArticleJsonLd(() =>
  rawConcept.value?.published === true
    ? {
        type: 'LearningResource',
        path: normalizedRoutePath.value,
        locale: locale.value,
        headline: concept.value.title,
        description: seoDescription.value,
        datePublished: concept.value.date,
        dateModified: concept.value.updated,
        image: concept.value.socialImage || concept.value.cardImage,
        about: concept.value.domain,
        keywords: concept.value.tags,
        sources: concept.value.sources,
        breadcrumbs: [
          { name: 'Aaron Guo', path: localePath('/') },
          { name: t('navigation.learn'), path: localePath('/learn') },
        ],
      }
    : null,
)

const { useScrollDepthTracking } = useRybbitAnalytics()
useScrollDepthTracking(normalizedRoutePath.value)
</script>

<template>
  <main class="folio-page folio-learn">
    <article>
      <header class="folio-page-head">
        <NuxtLink class="folio-back" :to="localePath('/learn')">{{ t('learn.back') }}</NuxtLink>
        <p class="folio-meta">
          <span>{{ concept.shortName }}</span>
          <span aria-hidden="true"> · </span>
          <span>{{ concept.domain }}</span>
          <template v-if="concept.fullName && concept.fullName !== concept.title">
            <span aria-hidden="true"> · </span>
            <span>{{ concept.fullName }}</span>
          </template>
          <template v-if="concept.maturity">
            <span aria-hidden="true"> · </span>
            <span>{{ concept.maturity }}</span>
          </template>
          <span aria-hidden="true"> · </span>
          <NuxtLink rel="author" :to="localePath('/about')">Aaron Guo</NuxtLink>
          <span aria-hidden="true"> · </span>
          <span>
            {{ t('learn.lastUpdated') }}
            <time :datetime="concept.updated">{{ formattedDate }}</time>
          </span>
        </p>
        <h1 class="folio-title">{{ concept.title }}</h1>
        <p class="folio-deck">{{ concept.description }}</p>
      </header>

      <figure class="learn-model" aria-labelledby="mental-model-title">
        <figcaption id="mental-model-title" class="folio-meta">
          {{ t('learn.mentalModel') }}
        </figcaption>
        <blockquote>{{ concept.mentalModel }}</blockquote>
      </figure>

      <figure
        v-if="concept.cardImage"
        class="learn-figure"
        :aria-labelledby="`visual-card-title-${conceptSlug}`"
      >
        <NuxtImg
          :src="concept.cardImage"
          :alt="concept.cardImageAlt || concept.title"
          width="1080"
          height="1350"
          sizes="sm:70vw md:240px"
          format="webp"
          quality="80"
          loading="lazy"
        />
        <figcaption>
          <p class="folio-meta">{{ t('learn.visualCardEyebrow') }}</p>
          <h2 :id="`visual-card-title-${conceptSlug}`" class="folio-section-title">
            {{ t('learn.visualCardTitle') }}
          </h2>
          <p>{{ t('learn.visualCardDescription') }}</p>
          <a class="learn-download" :href="concept.cardImage" download>
            {{ t('learn.downloadVisualCard') }}
          </a>
        </figcaption>
      </figure>

      <div v-if="visualComponent" class="learn-lab">
        <component :is="visualComponent" :locale="locale === 'zh' ? 'zh' : 'en'" />
      </div>

      <section class="learn-reading" aria-labelledby="deep-dive-title">
        <h2 id="deep-dive-title" class="folio-section-title">{{ t('learn.deepDive') }}</h2>
        <div class="folio-prose concept-prose">
          <ContentRenderer v-if="rawConcept" :value="rawConcept" />
        </div>
      </section>

      <section
        v-if="concept.neighbors?.length"
        class="learn-neighbors"
        aria-labelledby="neighbors-title"
      >
        <h2 id="neighbors-title" class="folio-section-title">{{ t('learn.relatedConcepts') }}</h2>
        <p class="folio-meta">
          {{ t('learn.relationships') }}
          <span aria-hidden="true"> · </span>
          {{ concept.neighbors.length }}
        </p>
        <ul>
          <li v-for="neighbor in concept.neighbors" :key="neighbor.name">
            <h3>{{ neighbor.name }}</h3>
            <p class="folio-meta">{{ neighbor.category }} · {{ neighbor.fullName }}</p>
            <p>{{ neighbor.summary }}</p>
          </li>
        </ul>
      </section>

      <section v-if="concept.sources?.length" class="learn-sources" aria-labelledby="sources-title">
        <p class="folio-meta">{{ t('learn.evidence') }}</p>
        <h2 id="sources-title" class="folio-section-title">{{ t('learn.sources') }}</h2>
        <ul>
          <li v-for="source in concept.sources" :key="source.url">
            <a :href="source.url" target="_blank" rel="noopener noreferrer">
              {{ source.title }} <span aria-hidden="true">↗</span>
            </a>
          </li>
        </ul>
      </section>
    </article>
  </main>
</template>

<style src="~/assets/css/folio-learn.css"></style>
