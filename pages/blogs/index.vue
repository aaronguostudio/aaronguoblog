<script lang="ts" setup>
import Fuse from 'fuse.js'
import { BLOG_LIST_FIELDS, NOTE_LIST_FIELDS, blogCollectionFor } from '~/utils/content-fields'
import {
  createCategoryCounts,
  getBlogCategories,
  getBlogCategoryLabel,
  normalizeBlogCategoryId,
  type BlogCategoryId,
} from '~/utils/blog-taxonomy'
import { extractBlogPostMeta } from '~/utils/type-guards'
import { prepareNotes, type NoteContentItem } from '~/utils/notes'
import { smartQuotes } from '~/utils/markdown/smart-quotes'
import {
  buildWritingEntries,
  chinesePhrases,
  groupByYear,
  matchesType,
  parseWritingType,
  yearSummary,
  type WritingType,
} from '~/utils/writing'
import { TOPIC_GUIDES, topicLabel } from '~/utils/topic-guides'
import { useSeo } from '~/utils/seo'

const { t, locale } = useI18n()
const route = useRoute()
const router = useRouter()
const localePath = useLocalePath()

// Nuxt Content applies a default query cap. Keep this above the complete archive.
const BLOG_ARCHIVE_QUERY_LIMIT = 1000
const isProduction = process.env.NODE_ENV === 'production'

/**
 * Essays and notes of the current locale. Only list fields are selected so the
 * prerendered payload carries no bodies.
 */
const blogCollection = blogCollectionFor(locale.value)
const notesCollection = locale.value === 'zh' ? 'notesZh' : 'notesEn'
const { data } = await useAsyncData(`writing-archive-${blogCollection}`, async () => {
  const [posts, notes] = await Promise.all([
    queryCollection(blogCollection).select(...BLOG_LIST_FIELDS).limit(BLOG_ARCHIVE_QUERY_LIMIT).all(),
    queryCollection(notesCollection).select(...NOTE_LIST_FIELDS).limit(BLOG_ARCHIVE_QUERY_LIMIT).all(),
  ])
  // Chinese titles break only between phrases. The phrases are computed here, once, so the
  // server's segmentation travels in the payload and the client never re-segments differently.
  const titlePhrases: Record<string, string[]> = {}
  if (locale.value === 'zh') {
    for (const item of [...posts, ...notes]) {
      const title = smartQuotes(String(item.title || ''))
      if (title) titlePhrases[title] = chinesePhrases(title)
    }
  }
  return { posts, notes, titlePhrases }
})

const entries = computed(() => {
  const essays = (data.value?.posts || [])
    .map((article) => {
      const meta = extractBlogPostMeta(article)
      return {
        sourceId: article.id,
        path: article.path.replace(/^\/blogs\/(en|zh)\//, '/blogs/'),
        title: article.title || meta.title,
        description: article.description || meta.description,
        date: meta.date,
        categories: getBlogCategories(meta),
        image: meta.image,
        tags: meta.tags,
        published: meta.published,
      }
    })
    .filter((post) => !isProduction || post.published)
  const notes = prepareNotes((data.value?.notes || []) as unknown as NoteContentItem[], {
    includeDrafts: !isProduction,
  })
  return buildWritingEntries(essays, notes)
})

/**
 * Filters live in the URL: ?type=essays|notes and ?categories=<topic>. Prerendered pages share
 * the unfiltered HTML, so the URL takes over after hydration.
 */
const filtersReady = ref(false)
onMounted(() => {
  filtersReady.value = true
})

const selectedType = computed<WritingType>({
  get: () => (filtersReady.value ? parseWritingType(route.query.type) : 'all'),
  set: (value) => {
    router.replace({ query: { ...route.query, type: value === 'all' ? undefined : value } })
  },
})

const selectedTopic = computed<BlogCategoryId | null>({
  get() {
    if (!filtersReady.value) return null
    const raw = route.query.categories
    const first = (Array.isArray(raw) ? raw.join(',') : raw || '').split(',')[0]
    return normalizeBlogCategoryId(first)
  },
  set(value) {
    router.replace({ query: { ...route.query, categories: value || undefined } })
  },
})

const searchQuery = ref('')

const fuse = computed(
  () =>
    new Fuse(entries.value, {
      keys: ['title', 'excerpt', 'keywords'],
      threshold: 0.4,
      ignoreLocation: true,
    }),
)

const searched = computed(() =>
  searchQuery.value.trim()
    ? fuse.value.search(searchQuery.value.trim()).map((result) => result.item)
    : entries.value,
)

const inTopic = computed(() => {
  const topic = selectedTopic.value
  return topic ? searched.value.filter((entry) => entry.categories.includes(topic)) : searched.value
})

const typeCounts = computed(() => ({
  all: inTopic.value.length,
  essays: inTopic.value.filter((entry) => entry.kind === 'essay').length,
  notes: inTopic.value.filter((entry) => entry.kind === 'note').length,
}))

// Topic pills, most-used first, counted over the essays the search leaves.
const topics = computed(() =>
  [...createCategoryCounts(searched.value.filter((entry) => entry.kind === 'essay'))]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([id, count]) => ({ id, count, label: getBlogCategoryLabel(id, locale.value) })),
)

const visible = computed(() =>
  inTopic.value.filter((entry) => matchesType(entry, selectedType.value)),
)
const years = computed(() => groupByYear(visible.value))

function chooseTopic(id: BlogCategoryId) {
  selectedTopic.value = selectedTopic.value === id ? null : id
}

function clearFilters() {
  searchQuery.value = ''
  router.replace({ query: { ...route.query, type: undefined, categories: undefined } })
}

const isFiltered = computed(
  () =>
    Boolean(searchQuery.value.trim()) ||
    Boolean(selectedTopic.value) ||
    selectedType.value !== 'all',
)

// Strings only this page needs, kept beside it instead of in the shared locale files.
const copy = computed(() => {
  const count = visible.value.length
  return locale.value === 'zh'
    ? {
        show: '显示',
        all: '全部',
        essays: '文章',
        notes: '手记',
        topics: '主题',
        results: `共 ${count} 篇`,
        emptyTitle: '没有找到',
        emptyText: isFiltered.value ? '换一个搜索词或主题试试。' : '暂时还没有文章。',
        clear: '清除筛选',
      }
    : {
        show: 'Show',
        all: 'All',
        essays: 'Essays',
        notes: 'Notes',
        topics: 'Topics',
        results: count === 1 ? '1 result' : `${count} results`,
        emptyTitle: 'Nothing found',
        emptyText: isFiltered.value
          ? 'Try other words or another topic.'
          : 'Nothing has been published yet.',
        clear: 'Clear filters',
      }
})

const typeOptions = computed(() =>
  (['all', 'essays', 'notes'] as const).map((value) => ({
    value,
    label: copy.value[value],
    count: typeCounts.value[value],
  })),
)

useSeo({
  title: t('blogs.title'),
  description: t('blogs.seoDescription'),
  url: route.path,
  locale: locale.value === 'zh' ? 'zh_CN' : 'en_US',
})
</script>

<template>
  <main class="folio-page wr-page wr-archive">
    <header class="wr-archive-head">
      <h1 class="wr-archive-title">{{ t('blogs.title') }}</h1>
      <p class="wr-archive-deck">{{ t('blogs.pageDescription') }}</p>
      <p class="wr-archive-guides">
        <span>{{ t('categories.guides') }}</span>
        <NuxtLink
          v-for="guide in TOPIC_GUIDES"
          :key="guide.id"
          class="wr-quiet-link"
          :to="localePath(`/topics/${guide.id}`)"
          >{{ topicLabel(guide.id, locale) }}</NuxtLink
        >
      </p>
    </header>

    <div class="wr-controls">
      <div class="wr-segment" role="group" :aria-label="copy.show">
        <button
          v-for="option in typeOptions"
          :key="option.value"
          type="button"
          :aria-pressed="selectedType === option.value"
          @click="selectedType = option.value"
        >
          {{ option.label }} <span class="wr-count">{{ option.count }}</span>
        </button>
      </div>
      <label class="wr-search">
        <svg
          aria-hidden="true"
          width="16"
          height="16"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          stroke-width="1.4"
          stroke-linecap="round"
        >
          <circle cx="7" cy="7" r="4.5" />
          <path d="M10.5 10.5L14 14" />
        </svg>
        <input
          v-model="searchQuery"
          type="search"
          :placeholder="t('blogs.searchPlaceholder')"
          :aria-label="t('blogs.searchPlaceholder')"
        />
      </label>
    </div>

    <div
      v-if="selectedType !== 'notes' && topics.length"
      class="wr-topics"
      role="group"
      :aria-label="copy.topics"
    >
      <button
        v-for="topic in topics"
        :key="topic.id"
        type="button"
        :aria-pressed="selectedTopic === topic.id"
        @click="chooseTopic(topic.id)"
      >
        {{ topic.label }} <span class="wr-count">{{ topic.count }}</span>
      </button>
    </div>

    <p class="sr-only" role="status">{{ copy.results }}</p>

    <section
      v-for="group in years"
      :key="group.year"
      class="wr-year-group"
      :aria-labelledby="`wr-year-${group.year}`"
    >
      <div class="wr-year-head">
        <h2 :id="`wr-year-${group.year}`">{{ group.year }}</h2>
        <p>{{ yearSummary(group.essays, group.notes, locale) }}</p>
      </div>
      <ol class="wr-entries">
        <BlogListRow
          v-for="entry in group.entries"
          :key="entry.path"
          :entry="entry"
          :title-phrases="data?.titlePhrases?.[entry.title]"
        />
      </ol>
    </section>

    <div v-if="!visible.length" class="wr-empty">
      <h2>{{ copy.emptyTitle }}</h2>
      <p>{{ copy.emptyText }}</p>
      <button v-if="isFiltered" type="button" class="wr-link" @click="clearFilters">
        {{ copy.clear }}
      </button>
    </div>
  </main>
</template>

<style src="~/assets/css/folio-writing.css"></style>
