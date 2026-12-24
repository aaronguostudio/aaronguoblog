<script lang="ts" setup>
import { BLOG_LIST_FIELDS, blogCollectionFor } from '~/utils/content-fields'
import { blogTagKeys } from '~/utils/blog-topics'
import { createCategoryCounts, getBlogCategoryLabel } from '~/utils/blog-taxonomy'
import { TOPIC_GUIDES, topicLabel } from '~/utils/topic-guides'
import { useI18n } from 'vue-i18n'

const { t, locale } = useI18n()

/**
 * Query blog posts from the collection corresponding to the current locale
 * Using a static key to ensure it's pre-rendered during build
 */
const blogCollection = blogCollectionFor(locale.value)
const { data } = await useAsyncData(`blog-categories-${blogCollection}`, () =>
  queryCollection(blogCollection).select(...BLOG_LIST_FIELDS).limit(1000).all(),
)

/**
 * Extract reader-facing categories from blog posts for the current locale
 */
const allCategories = computed(() => {
  if (!data.value) return new Map()

  const posts = data.value.filter(
    (article) => !import.meta.env.PROD || article.meta.published === true,
  )

  return createCategoryCounts(
    posts.map((blog) => ({
      category: blog.meta.category,
      categories: blog.meta.categories,
    })),
  )
})

const categoryCards = computed(() =>
  [...allCategories.value.entries()].map(([id, count]) => ({
    id,
    title: getBlogCategoryLabel(id, locale.value),
    count,
  })),
)

const guideCards = computed(() =>
  TOPIC_GUIDES.map(({ id }) => ({
    id,
    title: topicLabel(id, locale.value),
    count: (data.value || []).filter(
      (post) =>
        (!import.meta.env.PROD || post.meta.published === true) &&
        blogTagKeys(post.meta.tags).topics.has(id),
    ).length,
  })),
)

useSectionSeo(() => t('categories.title'), () => t('categories.seoDescription'))

</script>

<template>
  <main class="folio-page wr-page">
    <CategoryHero />
    <nav :aria-label="t('categories.title')">
      <CategoryCard
        v-for="category in categoryCards"
        :id="category.id"
        :key="category.id"
        :title="category.title"
        :count="category.count"
      />
    </nav>
    <nav class="wr-guides" aria-labelledby="wr-guides">
      <h2 id="wr-guides" class="wr-guides-heading">{{ t('categories.guides') }}</h2>
      <CategoryCard
        v-for="guide in guideCards"
        :id="guide.id"
        :key="guide.id"
        base="/topics"
        heading="h3"
        :title="guide.title"
        :count="guide.count"
      />
    </nav>
    <BlogEmpty v-if="categoryCards.length === 0" />
  </main>
</template>

<style src="~/assets/css/folio-writing.css"></style>
