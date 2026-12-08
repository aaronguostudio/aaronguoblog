<script lang="ts" setup>
import '~/assets/css/folio-signal.css'
import { useI18n } from 'vue-i18n'
import type { RadarLanguage, StaticRadarItem } from '~/composables/useStaticRadarSnapshot'
import { signalEditions } from '~/data/signal/editions'
import { SIGNAL_BRIEFS } from '~/data/signal/briefs'
import { SIGNAL_RESEARCH_THREADS } from '~/data/signal/threads'
import { selectPulseSnapshotItems, sortRadarItemsByDateDesc } from '~/utils/radar-snapshot'
import { createSignalBriefCards } from '~/utils/signal-briefs'
import { createSignalThreadCards } from '~/utils/signal-threads'

const { t, locale } = useI18n()
const route = useRoute()
const featuredEdition = computed(
  () =>
    (import.meta.dev && signalEditions.find((issue) => issue.date === route.query.edition)) ||
    signalEditions[0],
)
const previousEditions = computed(() =>
  signalEditions.filter((issue) => issue.date < featuredEdition.value.date).slice(0, 2),
)

type SignalItem = {
  id: number | string
  source: string
  url: string
  title: string
  searchTitles: string[]
  lang?: RadarLanguage
  image?: string
  summary?: string | null
  ai_summary?: string | null
  score?: number | string | null
  relevance?: number | string
  category: string
  created_at: string
  last_seen_at?: string | null
  published_at?: string | null
  topic_slug?: string
}

useHead({
  title: t('signal.title'),
  meta: [
    {
      name: 'description',
      content: t('signal.description'),
    },
  ],
})

defineOgImageComponent('About', {
  headline: 'Signal',
  title: 'Signal — AI Product Research',
  description: "Evidence, working theses, and the product ideas I'm watching.",
})

const activeSource = ref('')
const activeCategory = ref('')
const activeTopic = ref('')
const searchQuery = ref('')
const visibleLimit = ref(50)
const showPulseEvidence = ref(false)
const activeThreadSlug = ref('')
const { data: staticSnapshot, status } = await useStaticRadarSnapshot('signal-radar-latest')
const titleLanguage = computed(() => (locale.value === 'zh' ? 'zh' : 'en'))
const topics = computed(() => staticSnapshot.value?.topics || [])
const topicCategories = computed(
  () => new Map(topics.value.map((topic) => [topic.slug, topic.category])),
)
const hasActiveFilters = computed(() =>
  Boolean(
    searchQuery.value.trim() || activeSource.value || activeCategory.value || activeTopic.value,
  ),
)
const resetLabel = computed(() => (locale.value === 'zh' ? '清除筛选' : 'Reset filters'))

function resetFilters() {
  searchQuery.value = ''
  activeSource.value = ''
  activeCategory.value = ''
  activeTopic.value = ''
}

function languageLabel(lang?: RadarLanguage) {
  return lang && lang !== titleLanguage.value ? lang.toUpperCase() : ''
}

function trackSignalClick(item: Pick<SignalItem, 'id' | 'source' | 'topic_slug' | 'lang'>) {
  window.rybbit?.event('signal_click', {
    id: String(item.id),
    source: item.source,
    topic: item.topic_slug || 'general',
    lang: item.lang || 'other',
    locale: locale.value,
  })
}

function mapStaticItem(item: StaticRadarItem): SignalItem {
  const title = typeof item.title === 'string' ? { original: item.title } : item.title
  const topic = item.topic ?? item.topicSlug
  return {
    id: item.id,
    source: item.source,
    url: item.url,
    title: title[titleLanguage.value]?.trim() || title.original,
    searchTitles: Object.values(title).filter((value): value is string => Boolean(value)),
    lang: item.lang,
    image: item.image,
    summary: item.summary || '',
    ai_summary: item.aiSummary || '',
    score: item.score,
    relevance: item.relevance,
    category: item.category ?? topicCategories.value.get(topic || '') ?? 'general',
    topic_slug: topic,
    created_at: item.createdAt || '',
    last_seen_at: item.lastSeenAt || null,
    published_at: item.published_at ?? item.publishedAt ?? null,
  }
}

const researchSignalItems = computed(() =>
  sortRadarItemsByDateDesc((staticSnapshot.value?.items || []).map(mapStaticItem)),
)
const pulseDate = computed(() => staticSnapshot.value?.date || null)
const pulseItems = computed(() =>
  selectPulseSnapshotItems(researchSignalItems.value, staticSnapshot.value?.pulse?.topItemIds, 5),
)
const pulseText = computed(() =>
  t('signal.radarCoverage', { count: researchSignalItems.value.length }),
)

const filteredItems = computed(() => {
  const query = searchQuery.value.trim().toLowerCase()
  return researchSignalItems.value.filter((item) => {
    if (activeSource.value && item.source !== activeSource.value) return false
    if (activeCategory.value && item.category !== activeCategory.value) return false
    if (activeTopic.value && item.topic_slug !== activeTopic.value) return false
    return (
      !query ||
      [...item.searchTitles, item.source, item.summary, item.ai_summary]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(query)
    )
  })
})
watch([searchQuery, activeSource, activeCategory, activeTopic, staticSnapshot], () => {
  visibleLimit.value = 50
})
const totalCount = computed(() => filteredItems.value.length)
const allItems = computed(() => filteredItems.value.slice(0, visibleLimit.value))
const canLoadMore = computed(() => visibleLimit.value < totalCount.value)
const loadMoreSentinel = ref<HTMLElement | null>(null)
function loadMore() {
  visibleLimit.value += 50
}

useIntersectionObserver(
  loadMoreSentinel,
  ([entry]) => {
    if (entry?.isIntersecting) void loadMore()
  },
  { rootMargin: '600px 0px' },
)

function stripHtml(value: string) {
  if (!value) return ''
  return value
    .replace(/<[^>]*>/g, '')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .trim()
}

function isDuplicate(summary: string, title: string) {
  const normalizedSummary = summary.toLowerCase().trim()
  const normalizedTitle = title.trim()
  if (normalizedSummary === normalizedTitle) return true
  if (
    normalizedSummary.startsWith(normalizedTitle) &&
    normalizedSummary.length < normalizedTitle.length * 1.3
  ) {
    return true
  }
  return (
    normalizedTitle.startsWith(normalizedSummary) &&
    normalizedTitle.length < normalizedSummary.length * 1.3
  )
}

function getSummary(item: SignalItem): { text: string; isAi: boolean } | null {
  const title = stripHtml(item.title).toLowerCase()
  const ai = item.ai_summary ? stripHtml(item.ai_summary) : ''
  const regular = item.summary ? stripHtml(item.summary) : ''
  if (ai && !isDuplicate(ai, title)) return { text: ai, isAi: true }
  if (regular && !isDuplicate(regular, title)) return { text: regular, isAi: false }
  return null
}

function parseDate(value: string | null | undefined) {
  if (!value) return null
  const normalized = /^\d{4}-\d{2}-\d{2}$/.test(value)
    ? `${value}T00:00:00Z`
    : /(?:Z|[+-]\d{2}:?\d{2})$/.test(value)
      ? value
      : `${value.replace(' ', 'T')}Z`
  const date = new Date(normalized)
  return Number.isNaN(date.getTime()) ? null : date
}

function formatDisplayDate(value: string | null | undefined, includeYear = false) {
  const date = parseDate(value)
  if (!date) return t('signal.dateUnavailable')
  return new Intl.DateTimeFormat(locale.value === 'zh' ? 'zh-CN' : 'en-US', {
    month: locale.value === 'zh' ? 'numeric' : 'short',
    day: 'numeric',
    year: includeYear ? 'numeric' : undefined,
    timeZone: 'UTC',
  }).format(date)
}

function sourceLabel(source: string) {
  const labels: Record<string, string> = {
    grounding: t('signal.openWeb'),
    hackernews: 'Hacker News',
    'x-twitter': 'X',
    x: 'X',
    reddit: 'Reddit',
    producthunt: 'Product Hunt',
    github: 'GitHub',
    lobsters: 'Lobsters',
    arxiv: 'arXiv',
    youtube: 'YouTube',
    tiktok: 'TikTok',
    instagram: 'Instagram',
    polymarket: 'Polymarket',
    web: t('signal.openWeb'),
  }
  return labels[source] || source
}

function sourceIcon(source: string) {
  const icons: Record<string, string> = {
    grounding: 'heroicons:globe-alt',
    web: 'heroicons:globe-alt',
    hackernews: 'simple-icons:ycombinator',
    reddit: 'simple-icons:reddit',
    github: 'simple-icons:github',
    youtube: 'simple-icons:youtube',
    'x-twitter': 'ri:twitter-x-fill',
    x: 'ri:twitter-x-fill',
    arxiv: 'simple-icons:arxiv',
    producthunt: 'simple-icons:producthunt',
  }
  return icons[source] || 'heroicons:link'
}

function categoryLabel(category: string) {
  const labels: Record<string, string> = {
    ai: 'AI',
    coding: 'Code',
    indie: 'Indie',
    fintech: 'Fintech',
    management: 'Management',
    content: 'Content',
    general: 'General',
  }
  return labels[category] || category
}

const availableSources = computed(() =>
  (staticSnapshot.value?.stats || []).map((stat) => stat.source),
)
const availableCategories = computed(() =>
  [...new Set(researchSignalItems.value.map((item) => item.category).filter(Boolean))].sort(),
)

const threadCards = computed(() =>
  createSignalThreadCards({
    threads: SIGNAL_RESEARCH_THREADS,
    items: researchSignalItems.value,
    locale: locale.value,
    deepReads: staticSnapshot.value?.deepReads || [],
  }),
)

const lastThreadUpdate = SIGNAL_RESEARCH_THREADS.map((thread) => thread.lastUpdated)
  .sort()
  .at(-1)

const briefCards = computed(() =>
  createSignalBriefCards({
    briefs: SIGNAL_BRIEFS,
    locale: locale.value,
  }),
)

const pulseCards = computed(() =>
  pulseItems.value.map((item) => ({
    id: String(item.id),
    url: item.url,
    title: stripHtml(item.title),
    lang: item.lang,
    languageLabel: languageLabel(item.lang),
    image: item.image,
    source: item.source,
    topic_slug: item.topic_slug,
    summary: getSummary(item)?.text || '',
    sourceLabel: sourceLabel(item.source),
    sourceIcon: sourceIcon(item.source),
    publishedLabel: formatDisplayDate(item.published_at || item.created_at),
  })),
)

async function scrollToSection(id: string) {
  if (!import.meta.client) return
  await nextTick()
  const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
  document.getElementById(id)?.scrollIntoView({ behavior, block: 'start' })
}

async function openEvidenceWorkbench(topic = '') {
  activeTopic.value = topic
  activeSource.value = ''
  activeCategory.value = ''
  searchQuery.value = ''
  visibleLimit.value = 50
  await scrollToSection('signal-workbench')
}
</script>

<template>
  <div class="signal-page">
    <SignalReadingDesk
      :key="featuredEdition.date"
      :edition="featuredEdition"
      :previous-editions="previousEditions"
      link-cover
    />
    <main class="folio-page sig-main">
      <SignalEditionFinding :edition="featuredEdition" />

      <button
        type="button"
        class="sig-disclosure-bar"
        :aria-expanded="showPulseEvidence"
        aria-controls="signal-evidence"
        @click="showPulseEvidence = !showPulseEvidence"
      >
        <span class="sig-disclosure-label">
          {{ t('signal.radarReadout') }}
          <span v-if="pulseDate" class="folio-meta">
            · {{ formatDisplayDate(pulseDate, true) }}
          </span>
        </span>
        <Icon name="heroicons:chevron-down" class="sig-chevron" aria-hidden="true" />
      </button>

      <SignalPulse
        :open="showPulseEvidence"
        :pulse-text="pulseText"
        :pulse-date="pulseDate ? formatDisplayDate(pulseDate, true) : null"
        :heading="t('signal.radarReadout')"
        :description="t('signal.radarScope')"
        :machine-label="t('signal.machineReadout')"
        :evidence-label="t('signal.pulseEvidenceLabel')"
        :close-label="t('signal.close')"
        :full-evidence-label="t('signal.openWorkbench')"
        :pulse-cards="pulseCards"
        @signal-click="trackSignalClick"
        @close="showPulseEvidence = false"
        @open-workbench="openEvidenceWorkbench()"
      />

      <details class="sig-details">
        <summary class="sig-disclosure-bar">
          <span class="sig-disclosure-label">
            {{ t('signal.priorThreads') }}
            <span class="folio-meta"> · {{ formatDisplayDate(lastThreadUpdate, true) }}</span>
          </span>
          <Icon name="heroicons:chevron-down" class="sig-chevron" aria-hidden="true" />
        </summary>
        <SignalResearchThreads
          v-model:open-slug="activeThreadSlug"
          :threads="threadCards"
          :heading="t('signal.horizonTitle')"
          :description="t('signal.horizonDescription')"
          :now-label="t('signal.horizonNow')"
          :emerging-label="t('signal.horizonEmerging')"
          :watch-label="t('signal.horizonWatch')"
          :thesis-label="t('signal.activeThesis')"
          :take-label="t('signal.aaronsTake')"
          :question-label="t('signal.openQuestion')"
          :product-angle-label="t('signal.productHypothesis')"
          :supporting-signals-label="t('signal.supportingSignals')"
          :deep-read-section-label="t('signal.deepRead')"
          :deep-read-question-label="t('signal.deepReadQuestion')"
          :deep-read-synthesis-label="t('signal.deepReadSynthesis')"
          :deep-read-evidence-label="t('signal.deepReadEvidence')"
          :deep-read-caveat-label="t('signal.deepReadCaveat')"
          :deep-read-read-at-label="t('signal.deepReadReadAt')"
          :selected-source-label="t('signal.selectedSource')"
          :deep-read-label="t('signal.deepReadSource')"
          :research-note-label="t('signal.researchNote')"
          :archived-source-label="t('signal.archivedSource')"
          :related-items-label="t('signal.relatedItems')"
          :explore-related-label="t('signal.exploreRelatedEvidence')"
          :explore-all-label="t('signal.exploreAllEvidence')"
          :expand-label="t('signal.expand')"
          :collapse-label="t('signal.collapse')"
          @explore-topic="openEvidenceWorkbench"
          @explore-all="openEvidenceWorkbench()"
        />
      </details>

      <SignalBriefs
        :briefs="briefCards"
        :heading="t('signal.previousBriefings')"
        :description="t('signal.previousBriefingsDescription')"
        :latest-label="t('signal.briefsLatest')"
        :weekly-brief-label="t('signal.weeklyBrief')"
        :signals-distilled-label="t('signal.signalsDistilled')"
        :open-label="t('signal.openBrief')"
        :close-label="t('signal.closeBrief')"
      />

      <section id="signal-workbench" class="sig-section">
        <div class="sig-section-head">
          <div>
            <p class="folio-meta">{{ t('signal.evidenceEyebrow') }}</p>
            <h2 class="folio-section-title mt-1.5">{{ t('signal.researchWorkbench') }}</h2>
            <p class="folio-deck">{{ t('signal.workbenchDescription') }}</p>
          </div>
        </div>

        <div class="sig-filter-bar">
          <label class="relative block">
            <span class="sr-only">{{ t('signal.search') }}</span>
            <Icon
              name="heroicons:magnifying-glass"
              class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 opacity-55"
              aria-hidden="true"
            />
            <input
              v-model="searchQuery"
              type="search"
              :placeholder="t('signal.searchEvidence')"
              class="sig-input"
            />
          </label>

          <label>
            <span class="sr-only">{{ t('signal.sourceFilter') }}</span>
            <select v-model="activeSource" class="sig-select">
              <option value="">{{ t('signal.allSources') }}</option>
              <option v-for="source in availableSources" :key="source" :value="source">
                {{ sourceLabel(source) }}
              </option>
            </select>
          </label>

          <label>
            <span class="sr-only">{{ t('signal.categoryFilter') }}</span>
            <select v-model="activeCategory" class="sig-select">
              <option value="">{{ t('signal.allCategories') }}</option>
              <option v-for="category in availableCategories" :key="category" :value="category">
                {{ categoryLabel(category) }}
              </option>
            </select>
          </label>

          <label>
            <span class="sr-only">{{ t('signal.topicFilter') }}</span>
            <select v-model="activeTopic" class="sig-select">
              <option value="">{{ t('signal.allTopics') }}</option>
              <option v-for="topic in topics" :key="topic.slug" :value="topic.slug">
                {{ topic.name }}
              </option>
            </select>
          </label>
        </div>

        <div class="mt-4 flex flex-wrap items-center justify-between gap-3">
          <span class="folio-meta">
            {{ allItems.length }} / {{ totalCount }} {{ t('signal.browseableItems') }}
          </span>
          <button
            v-if="hasActiveFilters"
            type="button"
            class="sig-link-quiet"
            @click="resetFilters"
          >
            {{ resetLabel }}
          </button>
        </div>

        <div
          v-if="status === 'pending' && allItems.length === 0"
          class="flex items-center justify-center gap-3 py-16"
        >
          <Icon name="svg-spinners:180-ring" class="h-5 w-5" aria-hidden="true" />
          <span class="folio-meta">{{ t('signal.loading') }}</span>
        </div>

        <div v-else-if="allItems.length > 0" class="sig-list mt-3">
          <a
            v-for="item in allItems"
            :key="item.id"
            :href="item.url"
            target="_blank"
            rel="noopener noreferrer"
            class="sig-row"
            @click="trackSignalClick(item)"
          >
            <span class="min-w-0">
              <span class="folio-meta">
                {{ sourceLabel(item.source) }} · {{ categoryLabel(item.category) }} ·
                {{ formatDisplayDate(item.published_at || item.created_at) }}
              </span>
              <span class="sig-row-title">
                {{ stripHtml(item.title) }}
                <span v-if="languageLabel(item.lang)" class="sig-lang-code">
                  {{ languageLabel(item.lang) }}
                </span>
              </span>
              <span v-if="getSummary(item)" class="sig-row-summary">
                {{ getSummary(item)!.text }}
              </span>
            </span>
            <SignalEvidenceThumbnail :image="item.image" />
          </a>
        </div>

        <div v-else class="flex flex-col items-center justify-center py-16 text-center">
          <p class="folio-deck">{{ t('signal.empty') }}</p>
        </div>

        <div
          v-if="canLoadMore"
          ref="loadMoreSentinel"
          class="flex min-h-24 items-center justify-center py-8"
          aria-live="polite"
        >
          <button type="button" class="sig-button" @click="loadMore">
            {{ t('signal.loadMore') }}
          </button>
        </div>
      </section>
    </main>
  </div>
</template>
