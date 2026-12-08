<script setup lang="ts">
import type { BlogPost } from '@/types/blog'
import { navbarData, seoData } from '~/data'
import { getBlogCategories, getBlogCategoryLabel } from '~/utils/blog-taxonomy'
import { toIsoDate } from '~/utils/date'
import { useArticleJsonLd } from '~/utils/article-schema'

// Define a custom page name to avoid route name conflicts
definePageMeta({
  name: 'blogs-catchall',
})

const route = useRoute()
const { locale, t } = useI18n()
const localePath = useLocalePath()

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

const data = computed<BlogPost>(() => {
  const meta = articles?.value?.meta as unknown as BlogPost
  const defaultImage = '/blogs-img/blog.jpg'
  return {
    title: articles.value?.title || 'no-title available',
    description: articles.value?.description || 'no-description available',
    image: meta?.image || '', // Empty string instead of default - allows conditional display
    alt: meta?.alt || 'no alter data available',
    // Use defaultImage for ogImage only (for social sharing)
    ogImage: (articles?.value?.ogImage as unknown as string) || meta?.image || defaultImage,
    date: meta?.date || 'not-date-available',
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
    description: articles.value.description,
    datePublished: typeof meta.date === 'string' ? meta.date : undefined,
    dateModified: typeof meta.updated === 'string' ? meta.updated : undefined,
    image: socialImageUrl.value,
    author: typeof meta.author === 'string' ? meta.author : undefined,
    articleSection: data.value.categories?.[0]
      ? getBlogCategoryLabel(data.value.categories[0], locale.value)
      : undefined,
    keywords: data.value.tags,
  }
})
</script>

<template>
  <main class="folio-page wr-page">
    <NuxtLink class="folio-back" :to="localePath('/blogs')">
      <span aria-hidden="true">←</span> {{ t('portfolio.writing') }}
    </NuxtLink>

    <div class="wr-article">
      <article class="min-w-0">
        <BlogHeader
          :title="data.title"
          :image="data.image"
          :alt="data.alt"
          :date="data.date"
          :description="data.description"
          :categories="data.categories || []"
          :tags="data.tags"
        />
        <div class="wr-inline-media">
          <BlogMediaLinks :youtube="data.youtube" :audio="data.audio" />
        </div>
        <div
          class="folio-prose wr-body prose prose-pre:max-w-full prose-sm sm:prose-base md:prose-lg prose-h1:hidden prose-zinc dark:prose-invert prose-img:rounded-2xl prose-img:shadow-lg prose-img:my-8 prose-img:mx-auto prose-img:w-full"
        >
          <ContentRenderer v-if="articles" :value="articles">
            <template #empty>
              <p>No content found.</p>
            </template>
          </ContentRenderer>
        </div>

        <!-- End-of-post CTA -->
        <div class="mt-12 mb-8">
          <NewsletterSignup variant="inline" />
        </div>
      </article>

      <aside class="wr-rail">
        <BlogToc />
        <BlogMediaLinks :youtube="data.youtube" :audio="data.audio" />
      </aside>
    </div>
  </main>
</template>

<style src="~/assets/css/folio-writing.css"></style>
