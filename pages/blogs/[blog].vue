<script setup lang="ts">
import type { BlogPost } from '@/types/blog'
import { navbarData, seoData } from '~/data'
import { getBlogCategories, getBlogCategoryLabel } from '~/utils/blog-taxonomy'
import { toIsoDate } from '~/utils/date'
import { useArticleJsonLd } from '~/utils/article-schema'
import { BLOG_LIST_FIELDS, blogCollectionFor } from '~/utils/content-fields'
import { pickRelatedPosts } from '~/utils/related-posts'
import { smartQuotes } from '~/utils/markdown/smart-quotes'
import { bodyText, chinesePhrases, readingMinutes, writingListDate } from '~/utils/writing'

// Define a custom page name to avoid route name conflicts
definePageMeta({
  name: 'blogs-single',
})

const route = useRoute()
const { locale, t } = useI18n()
const localePath = useLocalePath()
const switchLocalePath = useSwitchLocalePath()

// Track scroll depth milestones (25%, 50%, 75%, 100%)
const { useScrollDepthTracking } = useRybbitAnalytics()
useScrollDepthTracking(route.path)

// Determine the correct collection and content path
const collection = computed(() => locale.value)

// Transform the URL path to the content path
const contentPath = computed(() => {
  // Extract the blog slug from the URL path
  let blogSlug = route.path

  // Remove language prefix if present
  if (route.path.startsWith('/zh/blogs/')) {
    blogSlug = route.path.replace('/zh/blogs/', '')
  } else if (route.path.startsWith('/blogs/')) {
    blogSlug = route.path.replace('/blogs/', '')
  }

  // Construct the content path based on the collection and slug
  return `/blogs/${collection.value}/${blogSlug}`
})

const { data: articles, error } = await useAsyncData(
  `blog-post-${route.path}`,
  () =>
    queryCollection(collection.value as 'en' | 'zh')
      .path(contentPath.value)
      .first(),
  {
    watch: [() => route.path],
  },
)

if (error.value) throw error.value
if (!articles.value || (import.meta.env.PROD && articles.value.meta?.published === false)) {
  throw createError({ statusCode: 404, statusMessage: 'Article not found' })
}

// Three posts to read next, chosen at build time so the payload carries only those three.
const { data: relatedPosts } = await useAsyncData(
  `blog-related-${route.path}`,
  async () => {
    const posts = await queryCollection(blogCollectionFor(locale.value))
      .select(...BLOG_LIST_FIELDS)
      .limit(1000)
      .all()
    return pickRelatedPosts(posts, contentPath.value, locale.value)
  },
  { watch: [() => route.path] },
)

// The same essay in the other language, when it is published.
const otherLocale = computed(() => (locale.value === 'zh' ? 'en' : 'zh'))
const { data: translationExists } = await useAsyncData(
  `blog-translation-${route.path}`,
  async () => {
    const slug = contentPath.value.split('/').pop()
    const other = await queryCollection(otherLocale.value as 'en' | 'zh')
      .path(`/blogs/${otherLocale.value}/${slug}`)
      .select('path', 'meta')
      .first()
    const meta = other?.meta as Record<string, unknown> | undefined
    return Boolean(other) && (!import.meta.env.PROD || meta?.published !== false)
  },
  { watch: [() => route.path] },
)
const translation = computed(() => {
  if (!translationExists.value) return null
  const zh = otherLocale.value === 'zh'
  return {
    to: switchLocalePath(otherLocale.value),
    lang: otherLocale.value,
    label: zh ? '中文版' : 'English',
    read: zh ? '读中文版' : 'Read in English',
  }
})

// Chinese titles break between phrases, never inside a word. Worked out once on the server
// and carried in the payload, so the browser shows the same breaks.
const { data: titlePhrases } = await useAsyncData(
  `blog-title-phrases-${route.path}`,
  async () =>
    locale.value === 'zh' && articles.value?.title ? chinesePhrases(articles.value.title) : [],
  { watch: [() => route.path] },
)

const readMinutes = computed(() => readingMinutes(bodyText(articles.value?.body)))

const relatedRows = computed(() =>
  (relatedPosts.value || []).map((post) => ({
    path: post.path,
    title: smartQuotes(post.title),
    date: toIsoDate(post.date)?.slice(0, 10) || '',
    listDate: writingListDate(post.date, locale.value),
  })),
)
const rssPath = computed(() => (locale.value === 'zh' ? '/zh/rss.xml' : '/rss.xml'))

const data = computed<BlogPost>(() => {
  const meta = articles?.value?.meta as unknown as BlogPost
  const defaultImage = '/blogs-img/blog.jpg'
  return {
    title: smartQuotes(articles.value?.title) || 'no-title available',
    // Search and share text: frontmatter `seo.description`, which Nuxt Content fills from `description`.
    description:
      articles.value?.seo?.description || articles.value?.description || 'no-description available',
    image: meta?.image || '', // Empty string instead of default - allows conditional display
    alt: meta?.alt || 'no alter data available',
    // Use defaultImage for ogImage only (for social sharing)
    ogImage: (articles?.value?.ogImage as unknown as string) || meta?.image || defaultImage,
    date: meta?.date || 'not-date-available',
    updated: meta?.updated,
    author: meta?.author,
    categories: getBlogCategories(meta || {}),
    tags: meta?.tags || [],
    published: meta?.published || false,
    youtube: meta?.youtube,
    audio: meta?.audio,
  }
})

const canonicalUrl = computed(() => new URL(route.path, seoData.mySite).toString())
const socialImageUrl = computed(() =>
  new URL(
    data.value.ogImage || data.value.image || '/blogs-img/blog.jpg',
    seoData.mySite,
  ).toString(),
)

useHead(() => ({
  title: data.value.title || '',
  meta: [
    { name: 'description', content: data.value.description },
    // Test on: https://developers.facebook.com/tools/debug/ or https://socialsharepreview.com/
    { property: 'og:site_name', content: navbarData.homeTitle },
    { property: 'og:type', content: 'article' },
    { property: 'article:published_time', content: toIsoDate(data.value.date) },
    // Only a real revision: the sitemap reads this tag for <lastmod>.
    ...(toIsoDate(data.value.updated)
      ? [{ property: 'article:modified_time', content: toIsoDate(data.value.updated) }]
      : []),
    {
      property: 'og:url',
      content: canonicalUrl.value,
    },
    {
      property: 'og:title',
      content: data.value.title,
    },
    {
      property: 'og:description',
      content: data.value.description,
    },
    {
      property: 'og:image',
      content: socialImageUrl.value,
    },
    // Test on: https://cards-dev.twitter.com/validator or https://socialsharepreview.com/
    { name: 'twitter:site', content: '@aaronguostudio' },
    { name: 'twitter:card', content: 'summary_large_image' },
    {
      name: 'twitter:url',
      content: canonicalUrl.value,
    },
    {
      name: 'twitter:title',
      content: data.value.title,
    },
    {
      name: 'twitter:description',
      content: data.value.description,
    },
    {
      name: 'twitter:image',
      content: socialImageUrl.value,
    },
  ],
  link: [
    {
      rel: 'canonical',
      href: canonicalUrl.value,
    },
  ],
}))

useArticleJsonLd(() => {
  const meta = articles.value?.meta as Record<string, unknown> | undefined
  if (!articles.value || meta?.published !== true || meta?.draft === true) return null
  return {
    type: 'BlogPosting',
    path: route.path,
    locale: locale.value,
    headline: articles.value.title,
    description: data.value.description,
    datePublished: typeof meta.date === 'string' ? meta.date : undefined,
    dateModified: typeof meta.updated === 'string' ? meta.updated : undefined,
    image: socialImageUrl.value,
    author: typeof meta.author === 'string' ? meta.author : undefined,
    articleSection: data.value.categories?.[0]
      ? getBlogCategoryLabel(data.value.categories[0], locale.value)
      : undefined,
    keywords: data.value.tags,
    breadcrumbs: [
      { name: 'Aaron Guo', path: localePath('/') },
      { name: t('portfolio.writing'), path: localePath('/blogs') },
    ],
  }
})
</script>

<template>
  <main class="folio-page wr-page">
    <article class="wr-article">
      <BlogHeader
        :title="data.title"
        :title-phrases="titlePhrases || []"
        :image="data.image"
        :alt="data.alt"
        :date="data.date"
        :categories="data.categories || []"
        :updated="data.updated"
        :author="data.author"
        :read-minutes="readMinutes"
        :youtube="data.youtube"
        :audio="data.audio"
        :translation="translation"
      />

      <div class="wr-article-grid">
        <div class="wr-article-main">
          <BlogToc class="wr-toc-inline" variant="fold" :links="articles?.body?.toc?.links" />
          <div
            class="folio-prose wr-body prose prose-pre:max-w-full prose-h1:hidden prose-zinc dark:prose-invert"
          >
            <ContentRenderer v-if="articles" :value="articles">
              <template #empty>
                <p>No content found.</p>
              </template>
            </ContentRenderer>
          </div>

          <section class="wr-after" :aria-label="locale === 'zh' ? '文末' : 'After the essay'">
            <p class="wr-after-name folio-signature" lang="en">Aaron Guo</p>
            <p class="wr-after-line">
              {{ t('portfolio.writingLine', { essays: t('portfolio.readMyWriting') }) }}
            </p>
            <div class="wr-after-actions">
              <NuxtLink class="folio-button" :to="localePath('/subscribe')">
                {{ t('newsletter.subscribe') }}
              </NuxtLink>
              <a class="wr-after-link" :href="rssPath">RSS</a>
              <NuxtLink
                v-if="translation"
                class="wr-after-link"
                :to="translation.to"
                :lang="translation.lang"
              >
                {{ translation.read }}
              </NuxtLink>
            </div>

            <template v-if="relatedRows.length">
              <h2 class="wr-after-heading">{{ t('portfolio.keepReading') }}</h2>
              <ul class="wr-next">
                <li v-for="post in relatedRows" :key="post.path">
                  <NuxtLink class="wr-next-link" :to="post.path">
                    <time v-if="post.listDate" :datetime="post.date">{{ post.listDate }}</time>
                    <span>{{ post.title }}</span>
                  </NuxtLink>
                </li>
              </ul>
            </template>
          </section>
        </div>

        <aside class="wr-rail">
          <BlogToc :links="articles?.body?.toc?.links" />
        </aside>
      </div>
    </article>
  </main>
</template>

<style src="~/assets/css/folio-writing.css"></style>
