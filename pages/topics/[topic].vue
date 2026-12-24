<script lang="ts" setup>
import { getBlogCategories } from '~/utils/blog-taxonomy'
import { BLOG_LIST_FIELDS, blogCollectionFor } from '~/utils/content-fields'
import { findTopicGuide, layOutTopicGuide, topicLabel } from '~/utils/topic-guides'
import { extractBlogPostMeta } from '~/utils/type-guards'
import { buildWritingEntries, chinesePhrases } from '~/utils/writing'

const route = useRoute()
const { locale, t } = useI18n()
const localePath = useLocalePath()

const guide = findTopicGuide(route.params.topic)
if (!guide) throw createError({ status: 404, statusText: 'Topic not found' })

const title = topicLabel(guide.id, locale.value)
const text = (value: { en: string; zh: string }) => (locale.value === 'zh' ? value.zh : value.en)

// Laid out on the server, so the payload carries only the essays on this page.
const { data: sections } = await useAsyncData(`topic-${locale.value}-${guide.id}`, async () => {
  const posts = await queryCollection(blogCollectionFor(locale.value))
    .select(...BLOG_LIST_FIELDS)
    .limit(1000)
    .all()
  const essays = posts
    .map((post) => ({ post, meta: extractBlogPostMeta(post) }))
    .filter(({ meta }) => !import.meta.env.PROD || meta.published)
    .map(({ post, meta }) => ({
      sourceId: post.id,
      path: post.path.replace(/^\/blogs\/(en|zh)\//, '/blogs/'),
      title: meta.title,
      description: meta.description,
      date: meta.date,
      categories: getBlogCategories(meta),
      image: meta.image,
      tags: meta.tags,
    }))
  return layOutTopicGuide(guide, buildWritingEntries(essays, []), locale.value).map((section) => ({
    ...section,
    entries: section.entries.map((entry) => ({
      entry,
      phrases: locale.value === 'zh' ? chinesePhrases(entry.title) : [],
    })),
  }))
})

useSectionSeo(
  () => title,
  () => text(guide.description),
)
</script>

<template>
  <main class="folio-page wr-page">
    <header class="folio-page-head">
      <NuxtLink class="folio-back" :to="localePath('/categories')">
        <span aria-hidden="true">←</span> {{ t('categories.title') }}
      </NuxtLink>
      <h1 class="folio-title">{{ title }}</h1>
      <p class="folio-deck">{{ text(guide.intro) }}</p>
    </header>

    <section
      v-for="(section, index) in sections || []"
      :key="index"
      class="wr-year-group"
      :aria-labelledby="`wr-section-${index}`"
    >
      <div class="wr-year-head">
        <h2 :id="`wr-section-${index}`">{{ section.title || t('categories.moreEssays') }}</h2>
      </div>
      <ol class="wr-entries">
        <BlogListRow
          v-for="{ entry, phrases } in section.entries"
          :key="entry.path"
          :entry="entry"
          :title-phrases="phrases"
          show-year
        />
      </ol>
    </section>
  </main>
</template>

<style src="~/assets/css/folio-writing.css"></style>
