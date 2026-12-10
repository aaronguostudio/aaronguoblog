<script lang="ts" setup>
import { BLOG_LIST_FIELDS, blogCollectionFor } from '~/utils/content-fields'
import type { BlogPost } from '@/types/blog'
import { sortBlogPosts } from '~/utils/blog-order'
import {
  getBlogCategories,
  getBlogCategoryLabel,
  normalizeBlogCategoryId,
} from '~/utils/blog-taxonomy'

definePageMeta({
  middleware: (to) => {
    const slug = String(to.params.category)
    const canonical = normalizeBlogCategoryId(slug)
    if (!canonical) throw createError({ statusCode: 404, statusMessage: 'Category not found' })
    if (canonical !== slug) {
      const base = to.path.startsWith('/zh/') ? '/zh/categories/' : '/categories/'
      return navigateTo(
        { path: base + canonical, query: to.query, hash: to.hash },
        { redirectCode: 301, replace: true },
      )
    }
  },
})

const route = useRoute()
const { locale } = useI18n()

// Take category from route params and normalize to the canonical id.
const categoryId = computed(() => {
  const name = route.params.category || ''
  let strName = ''

  if (Array.isArray(name)) strName = name.at(0) || ''
  else strName = name

  return normalizeBlogCategoryId(strName)
})

const categoryTitle = computed(() =>
  categoryId.value ? getBlogCategoryLabel(categoryId.value, locale.value) : '',
)

/**
 * Query blog posts from the collection corresponding to the current locale
 * Using a static key to ensure it's pre-rendered during build
 */
const blogCollection = blogCollectionFor(locale.value)
const { data } = await useAsyncData(`blog-category-posts-${blogCollection}`, () =>
  queryCollection(blogCollection).select(...BLOG_LIST_FIELDS).limit(1000).all(),
)

/**
 * Filter and format blog posts for the current locale and category
 */
const formattedData = computed(() => {
  if (!data.value) return []

  const posts = data.value

  // Filter posts by category
  const filteredPosts = posts.filter((article) => {
    const meta = article.meta as unknown as BlogPost
    if (!categoryId.value) return false
    return (
      (!import.meta.env.PROD || meta.published === true) &&
      getBlogCategories(meta).includes(categoryId.value)
    )
  })

  // Same publication order as the Writing archive
  const cards = filteredPosts.map((article) => {
    const meta = article.meta as unknown as BlogPost

    // Extract the blog slug from the content path
    const contentPath = article.path
    const blogSlug = contentPath.replace(`/blogs/${locale.value}/`, '')

    // Create the localized URL path
    const localePath = locale.value === 'en' ? `/blogs/${blogSlug}` : `/zh/blogs/${blogSlug}`

    return {
      sourceId: article.id,
      path: localePath,
      title: article.title || 'no-title available',
      description: article.description || 'no-description available',
      image: meta.image || '',
      alt: meta.alt || 'no alter data available',
      ogImage: meta.ogImage || '/blogs-img/blog.jpg',
      date: meta.date || 'not-date-available',
      categories: getBlogCategories(meta),
      tags: meta.tags || [],
      published: meta.published || false,
    }
  })

  return sortBlogPosts(cards)
})

const description = computed(() =>
  locale.value === 'zh'
    ? '关于' + categoryTitle.value + '的文章'
    : 'Writing on ' + categoryTitle.value,
)
useSectionSeo(
  () => categoryTitle.value,
  () => description.value,
)

</script>

<template>
  <main class="folio-page wr-page">
    <CategoryTopic />
    <div v-if="formattedData.length" class="wr-list">
      <ArchiveCard
        v-for="post in formattedData"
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
    <BlogEmpty v-else />
  </main>
</template>

<style src="~/assets/css/folio-writing.css"></style>
