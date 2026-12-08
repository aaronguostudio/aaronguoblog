<script setup lang="ts">
import type { LearnContentItem } from '~/utils/learn'
import { filterLearn, prepareLearn } from '~/utils/learn'
import { useSeo } from '~/utils/seo'

const { locale, t } = useI18n()
const localePath = useLocalePath()

const query = ref('')
const selectedDomain = ref('all')
const searchInput = ref<HTMLInputElement | null>(null)

const { data } = await useAsyncData('all-learn-concepts', () =>
  Promise.all([queryCollection('learnEn').all(), queryCollection('learnZh').all()]),
)

const concepts = computed(() => {
  if (!data.value) return []
  const items = data.value[locale.value === 'zh' ? 1 : 0] as unknown as LearnContentItem[]
  return prepareLearn(items, { includeDrafts: process.env.NODE_ENV !== 'production' })
})

const domains = computed(() => {
  const counts = new Map<string, { key: string; label: string; count: number }>()

  concepts.value.forEach((concept) => {
    const current = counts.get(concept.domainKey)
    counts.set(concept.domainKey, {
      key: concept.domainKey,
      label: concept.domain,
      count: (current?.count || 0) + 1,
    })
  })

  return [...counts.values()].sort((left, right) => left.label.localeCompare(right.label))
})

const visibleConcepts = computed(() =>
  filterLearn(concepts.value, {
    query: query.value,
    domainKey: selectedDomain.value,
  }),
)

function clearFilters() {
  query.value = ''
  selectedDomain.value = 'all'
  searchInput.value?.focus()
}

function handleSearchShortcut(event: KeyboardEvent) {
  const target = event.target as HTMLElement | null
  if (event.key !== '/' || target?.matches('input, textarea, select, [contenteditable="true"]'))
    return

  event.preventDefault()
  searchInput.value?.focus()
}

onMounted(() => window.addEventListener('keydown', handleSearchShortcut))
onBeforeUnmount(() => window.removeEventListener('keydown', handleSearchShortcut))

watch(locale, () => {
  query.value = ''
  selectedDomain.value = 'all'
})

const canonicalPath = computed(() => (locale.value === 'zh' ? '/zh/learn' : '/learn'))

useSeo({
  title: t('learn.title'),
  description: t('learn.description'),
  url: canonicalPath.value,
  locale: locale.value === 'zh' ? 'zh_CN' : 'en_US',
})

defineOgImageComponent('About', {
  title: t('learn.title'),
  description: t('learn.description'),
})
</script>

<template>
  <main class="folio-page folio-learn">
    <header class="folio-page-head">
      <p class="folio-meta">
        {{ t('learn.eyebrow') }}
        <span aria-hidden="true"> · </span>
        {{ t('learn.count', { count: concepts.length }) }}
      </p>
      <h1 class="folio-title">{{ t('learn.title') }}</h1>
      <p class="folio-deck">{{ t('learn.description') }}</p>
    </header>

    <section class="learn-index" :aria-label="t('learn.archiveLabel')">
      <div class="learn-search">
        <label for="pattern-search" class="sr-only">{{ t('learn.searchLabel') }}</label>
        <input
          id="pattern-search"
          ref="searchInput"
          v-model="query"
          type="search"
          :placeholder="t('learn.searchPlaceholder')"
          aria-keyshortcuts="/"
        />
        <kbd aria-hidden="true">/</kbd>
      </div>

      <div class="learn-browser">
        <div class="learn-domains" role="group" :aria-label="t('learn.browseByDomain')">
          <p class="folio-meta learn-domain-label" aria-hidden="true">
            {{ t('learn.domainsLabel') }}
          </p>
          <button
            type="button"
            :class="{ 'is-selected': selectedDomain === 'all' }"
            :aria-pressed="selectedDomain === 'all'"
            @click="selectedDomain = 'all'"
          >
            {{ t('learn.allDomains') }}
            <span>{{ concepts.length }}</span>
          </button>
          <button
            v-for="domain in domains"
            :key="domain.key"
            type="button"
            :class="{ 'is-selected': selectedDomain === domain.key }"
            :aria-pressed="selectedDomain === domain.key"
            @click="selectedDomain = domain.key"
          >
            {{ domain.label }}
            <span>{{ domain.count }}</span>
          </button>
        </div>

        <div>
          <div class="learn-list-head">
            <h2 class="folio-section-title">{{ t('learn.conceptsLabel') }}</h2>
            <p class="folio-meta" aria-live="polite">
              {{ t('learn.resultCount', { count: visibleConcepts.length }) }}
            </p>
          </div>

          <ol v-if="visibleConcepts.length" class="learn-list">
            <li v-for="concept in visibleConcepts" :key="concept.path">
              <NuxtLink
                :to="localePath(concept.path)"
                class="learn-row"
                :class="{ 'has-card': concept.cardImage }"
              >
                <div v-if="concept.cardImage" class="learn-row-art aspect-[4/5] self-center">
                  <NuxtImg
                    :src="concept.cardImage"
                    :alt="concept.cardImageAlt || concept.title"
                    width="176"
                    height="220"
                    sizes="88px"
                    format="webp"
                    quality="72"
                    loading="lazy"
                    class="block h-full w-full object-contain"
                  />
                </div>
                <div class="learn-row-copy">
                  <p class="folio-meta">
                    <span>{{ concept.domain }}</span>
                    <span>{{ concept.shortName }}</span>
                    <time :datetime="concept.updated">{{ concept.updated }}</time>
                  </p>
                  <h2>{{ concept.title }}</h2>
                  <p>{{ concept.description }}</p>
                </div>
                <span class="learn-row-go" aria-hidden="true">↗</span>
              </NuxtLink>
            </li>
          </ol>

          <div v-else class="learn-empty">
            <h2 class="folio-section-title">
              {{ concepts.length ? t('learn.noResultsTitle') : t('learn.empty') }}
            </h2>
            <p v-if="concepts.length">{{ t('learn.noResultsDescription') }}</p>
            <button
              v-if="concepts.length"
              type="button"
              class="learn-text-button"
              @click="clearFilters"
            >
              {{ t('learn.clearFilters') }}
            </button>
          </div>
        </div>
      </div>
    </section>
  </main>
</template>

<style src="~/assets/css/folio-learn.css"></style>
