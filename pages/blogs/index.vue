<script lang="ts" setup>
import Fuse from 'fuse.js'
import { sortBlogPosts } from '~/utils/blog-order'
import {
  createCategoryCounts,
  getBlogCategories,
  normalizeBlogCategoryId,
} from '~/utils/blog-taxonomy'
import { extractBlogPostMeta } from '~/utils/type-guards'
import { useSeo } from '~/utils/seo'

const { t, locale } = useI18n()
const route = useRoute()
const router = useRouter()

// Nuxt Content applies a default query cap. Keep this above the complete
// published archive so pagination can operate on the full catalog.
const BLOG_ARCHIVE_QUERY_LIMIT = 1000

/**
 * Pagination and search state
 */
const elementPerPage = ref(24)
const pageNumber = ref(1)
const searchQuery = ref('')
const isMobileFilterPanelOpen = ref(false)

/**
 * Category filter state
 */
// Prerendered archives initially share the unfiltered HTML; the URL owns filters after hydration.
const filtersReady = ref(false)
onMounted(() => {
  filtersReady.value = true
})
const selectedCategories = computed<string[]>({
  get() {
    if (!filtersReady.value) return []
    const raw = route.query.categories
    const value = Array.isArray(raw) ? raw.join(',') : raw || ''
    return value
      .split(',')
      .map(normalizeBlogCategoryId)
      .filter((id) => id !== null)
  },
  set(value) {
    router.push({
      query: { ...route.query, categories: value.length ? value.join(',') : undefined },
    })
  },
})

const activeMobileFilterCount = computed(() => {
  return selectedCategories.value.length + (searchQuery.value.trim() ? 1 : 0)
})

/**
 * Reset to the first page whenever the search query changes
 */
watch(searchQuery, () => {
  pageNumber.value = 1
})

/**
 * Reset to the first page whenever the selected categories change
 */
watch(
  selectedCategories,
  () => {
    pageNumber.value = 1
  },
  { deep: true },
)

/**
 * Query blog posts from the collection corresponding to the current locale
 * Using a static key to ensure it's pre-rendered during build
 */
const { data } = await useAsyncData('all-blog-posts-page', () =>
  Promise.all([
    queryCollection('en').limit(BLOG_ARCHIVE_QUERY_LIMIT).all(),
    queryCollection('zh').limit(BLOG_ARCHIVE_QUERY_LIMIT).all(),
  ]),
)

/**
 * Extract reader-facing categories from blog posts
 */
const allCategories = computed(() => createCategoryCounts(formattedData.value))

/**
 * Format and process blog post data for the current locale
 */
const formattedData = computed(() => {
  if (!data.value) return []

  // Get the posts for the current locale (index 0 for English, index 1 for Chinese)
  const localeIndex = locale.value === 'en' ? 0 : 1
  const posts = data.value[localeIndex]

  // Map content data to BlogPost objects
  const formattedPosts = posts.map((article) => {
    // Extract metadata using our utility function
    const meta = extractBlogPostMeta(article)

    // Extract the blog slug from the content path
    const contentPath = article.path
    const blogSlug = contentPath.replace(`/blogs/${locale.value}/`, '')

    // Create the localized URL path
    const localePath = locale.value === 'en' ? `/blogs/${blogSlug}` : `/zh/blogs/${blogSlug}`

    return {
      sourceId: article.id,
      path: localePath,
      title: article.title || meta.title,
      description: article.description || meta.description,
      image: meta.image,
      alt: meta.alt,
      ogImage: meta.ogImage,
      date: meta.date,
      categories: getBlogCategories(meta),
      tags: meta.tags,
      topics: meta.topics,
      published: meta.published,
    }
  })

  // Filter out unpublished posts in production
  const publishedPosts =
    process.env.NODE_ENV === 'production'
      ? formattedPosts.filter((post) => post.published)
      : formattedPosts

  // Keep the archive and homepage in the same publication order.
  return sortBlogPosts(publishedPosts)
})

/**
 * Setup search functionality with Fuse.js
 */
const fuse = computed(() => {
  return new Fuse(formattedData.value, {
    keys: ['title', 'description', 'tags'],
    threshold: 0.4,
    includeScore: false,
  })
})

/**
 * Filter data based on search query and selected categories
 */
const searchData = computed(() => {
  let filteredData = formattedData.value

  // First filter by search query
  if (searchQuery.value.trim()) {
    const results = fuse.value.search(searchQuery.value)
    filteredData = results.map((result) => result.item)
  }

  // Then filter by selected categories
  if (selectedCategories.value.length > 0) {
    filteredData = filteredData.filter((post) => {
      // Check if post has at least one of the selected categories
      return selectedCategories.value.some((category) => post.categories.includes(category))
    })
  }

  return filteredData
})

/**
 * Paginate the data
 */
const paginatedData = computed(() => {
  const startIndex = (pageNumber.value - 1) * elementPerPage.value
  const endIndex = pageNumber.value * elementPerPage.value

  return searchData.value.slice(startIndex, endIndex)
})

/**
 * Calculate total pages
 */
const totalPages = computed(() => {
  const totalContent = searchData.value.length || 0
  return Math.ceil(totalContent / elementPerPage.value)
})

/**
 * Pagination controls. A page change returns the reader to the top of the list.
 */
const listTop = ref<HTMLElement | null>(null)

function goToPage(page: number) {
  if (page < 1 || page > totalPages.value) return
  pageNumber.value = page
  nextTick(() => listTop.value?.scrollIntoView({ block: 'start' }))
}

function onPreviousPage() {
  goToPage(pageNumber.value - 1)
}

function onNextPage() {
  goToPage(pageNumber.value + 1)
}

function clearCategories() {
  selectedCategories.value = []
}

/**
 * Mobile filter sheet: focus moves into it, Escape closes it, focus returns to the trigger.
 */
const filterTrigger = ref<HTMLElement | null>(null)
const filterClose = ref<HTMLElement | null>(null)

function closeMobileFilters() {
  isMobileFilterPanelOpen.value = false
  nextTick(() => filterTrigger.value?.focus())
}

watch(isMobileFilterPanelOpen, (open) => {
  if (open) nextTick(() => filterClose.value?.focus())
})

// Strings that only this page needs, kept beside it instead of in the shared locale files.
const copy = computed(() => {
  const count = searchData.value.length
  const filtered = Boolean(searchQuery.value.trim()) || selectedCategories.value.length > 0

  return locale.value === 'zh'
    ? {
        results: `${count} 篇文章`,
        emptyTitle: '没有找到文章',
        emptyText: filtered ? '换一个搜索词或分类，或浏览全部文章。' : '暂时还没有文章。',
        clearSearch: '清除搜索',
        clearCategories: '清除分类',
        pagination: '文章分页',
        previous: '上一页',
        next: '下一页',
      }
    : {
        results: count === 1 ? '1 post' : `${count} posts`,
        emptyTitle: 'No posts found',
        emptyText: filtered
          ? 'Try different search terms, categories, or browse all posts.'
          : 'No blog posts are available yet.',
        clearSearch: 'Clear search',
        clearCategories: 'Clear categories',
        pagination: 'Writing pages',
        previous: 'Previous page',
        next: 'Next page',
      }
})

/**
 * SEO configuration
 */
useSeo({
  title: t('blogs.title'),
  description: t('blogs.description'),
  url: '/blogs',
})

// Generate OG Image
defineOgImage({
  props: {
    title: t('blogs.title'),
    description: t('blogs.description'),
    siteName: 'Aaron Guo',
  },
})
</script>

<template>
  <main class="folio-page wr-page">
    <header class="folio-page-head">
      <h1 class="folio-title">{{ t('portfolio.writing') }}</h1>
      <p class="folio-deck">{{ t('blogs.pageDescription') }}</p>
    </header>

    <div class="grid grid-cols-1 gap-x-12 lg:grid-cols-4">
      <!-- Category filter column -->
      <div class="hidden lg:col-span-1 lg:block">
        <div class="sticky top-24">
          <BlogCategoryFilter
            :all-categories="allCategories"
            :selected-categories="selectedCategories"
            @update:selected-categories="selectedCategories = $event"
          />
        </div>
      </div>

      <div class="min-w-0 lg:col-span-3">
        <div class="mb-5 lg:hidden">
          <button
            ref="filterTrigger"
            type="button"
            class="wr-filter-trigger"
            aria-haspopup="dialog"
            @click="isMobileFilterPanelOpen = true"
          >
            <span>
              <Icon name="heroicons:adjustments-horizontal" aria-hidden="true" />
              {{ t('blogs.filterAndSearch') }}
            </span>
            <span>
              <span
                v-if="activeMobileFilterCount"
                :aria-label="t('blogs.activeFilters', { count: activeMobileFilterCount })"
              >
                {{ activeMobileFilterCount }}
              </span>
              <Icon name="heroicons:chevron-down" aria-hidden="true" />
            </span>
          </button>
        </div>

        <div class="hidden pb-8 lg:block">
          <label class="wr-search">
            <Icon name="heroicons:magnifying-glass" aria-hidden="true" />
            <input
              v-model="searchQuery"
              type="search"
              :placeholder="t('blogs.searchPlaceholder')"
              :aria-label="t('blogs.searchPlaceholder')"
            />
          </label>
        </div>

        <p ref="listTop" class="wr-status" role="status">{{ copy.results }}</p>

        <div v-auto-animate class="wr-list">
          <ArchiveCard
            v-for="post in paginatedData"
            :key="post.path"
            :path="post.path"
            :title="post.title"
            :date="post.date"
            :description="post.description"
            :image="post.image"
            :alt="post.alt"
            :og-image="post.ogImage"
            :categories="post.categories"
            :tags="post.tags"
            :published="post.published"
          />
        </div>

        <div v-if="paginatedData.length === 0" class="wr-empty">
          <h2 class="folio-section-title">{{ copy.emptyTitle }}</h2>
          <p>{{ copy.emptyText }}</p>
          <div class="wr-empty-actions">
            <button v-if="searchQuery" type="button" class="wr-link" @click="searchQuery = ''">
              {{ copy.clearSearch }}
            </button>
            <button
              v-if="selectedCategories.length > 0"
              type="button"
              class="wr-link"
              @click="clearCategories"
            >
              {{ copy.clearCategories }}
            </button>
          </div>
        </div>

        <nav v-if="totalPages > 1" class="wr-pagination" :aria-label="copy.pagination">
          <span>{{ pageNumber }} / {{ totalPages }}</span>
          <div>
            <button
              type="button"
              class="wr-icon-button"
              :disabled="pageNumber <= 1"
              :aria-label="copy.previous"
              @click="onPreviousPage"
            >
              <Icon name="heroicons:chevron-left" aria-hidden="true" />
            </button>
            <button
              type="button"
              class="wr-icon-button"
              :disabled="pageNumber >= totalPages"
              :aria-label="copy.next"
              @click="onNextPage"
            >
              <Icon name="heroicons:chevron-right" aria-hidden="true" />
            </button>
          </div>
        </nav>
      </div>
    </div>

    <div
      v-if="isMobileFilterPanelOpen"
      class="fixed inset-0 z-50 lg:hidden"
      role="dialog"
      aria-modal="true"
      aria-labelledby="mobile-writing-filters-title"
      @keydown.esc="closeMobileFilters"
    >
      <button
        type="button"
        class="absolute inset-0 bg-black/70"
        tabindex="-1"
        :aria-label="t('blogs.closeFilters')"
        @click="closeMobileFilters"
      />
      <div class="wr-sheet">
        <div class="wr-sheet-head">
          <h2 id="mobile-writing-filters-title" class="folio-section-title">
            {{ t('blogs.filterDialogTitle') }}
          </h2>
          <button
            ref="filterClose"
            type="button"
            class="wr-icon-button"
            :aria-label="t('blogs.closeFilters')"
            @click="closeMobileFilters"
          >
            <Icon name="heroicons:x-mark" aria-hidden="true" />
          </button>
        </div>

        <label class="wr-search mb-5">
          <Icon name="heroicons:magnifying-glass" aria-hidden="true" />
          <input
            v-model="searchQuery"
            type="search"
            :placeholder="t('blogs.searchPlaceholder')"
            :aria-label="t('blogs.searchPlaceholder')"
          />
        </label>

        <div class="min-h-0 flex-1 overflow-y-auto">
          <BlogCategoryFilter
            :all-categories="allCategories"
            :selected-categories="selectedCategories"
            @update:selected-categories="selectedCategories = $event"
          />
        </div>

        <button type="button" class="wr-sheet-apply" @click="closeMobileFilters">
          {{ t('blogs.showResults') }}
        </button>
      </div>
    </div>
  </main>
</template>

<style src="~/assets/css/folio-writing.css"></style>
