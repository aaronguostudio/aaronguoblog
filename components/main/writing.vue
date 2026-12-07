<script setup lang="ts">
import { sortBlogPosts } from '~/utils/blog-order'
import { formatISODate } from '~/utils/date'
import { extractBlogPostMeta } from '~/utils/type-guards'

const { locale, t } = useI18n()
const localePath = useLocalePath()
const language = locale.value === 'zh' ? 'zh' : 'en'
const readingPicks = new Set([
  '/blogs/making-got-cheap-attention-did-not',
  '/blogs/building-orbit-courier',
])
const { data: posts } = await useAsyncData('portfolio-writing-' + language, async () => {
  const entries = await queryCollection(language)
    .select('id', 'path', 'title', 'description', 'meta')
    .limit(1000)
    .all()
  const published = entries.flatMap((entry) => {
    const { published, date, image } = extractBlogPostMeta(entry)
    if (!published) return []
    return [
      {
        sourceId: entry.id,
        date: formatISODate(date),
        path: entry.path.replace(/^\/blogs\/(en|zh)\//, '/blogs/'),
        image,
        title: entry.title,
        description: entry.description,
      },
    ]
  })
  const [latest, ...archive] = sortBlogPosts(published)
  if (!latest) return []
  const picks = archive.filter((post) => readingPicks.has(post.path))
  const otherPosts = archive.filter((post) => !readingPicks.has(post.path))
  return [latest, ...picks, ...otherPosts].slice(0, 3)
})
</script>

<template>
  <section
    v-if="posts?.length"
    id="writing"
    class="folio-reading"
    aria-labelledby="folio-writing-heading"
  >
    <div class="folio-section-head">
      <h2 id="folio-writing-heading">{{ t('portfolio.writing') }}</h2>
      <NuxtLink class="folio-more" :to="localePath('/blogs')">
        {{ t('portfolio.allWriting') }} <span aria-hidden="true">↗</span>
      </NuxtLink>
    </div>
    <ul class="folio-essays">
      <li v-for="post in posts" :key="post.path">
        <NuxtLink
          class="folio-essay"
          :class="{ 'has-cover': post.image }"
          :to="localePath(post.path)"
        >
          <NuxtImg
            v-if="post.image"
            class="folio-essay-thumb"
            :src="post.image"
            width="110"
            height="76"
            densities="1x 2x"
            fit="cover"
            format="webp"
            loading="lazy"
            alt=""
          />
          <div>
            <time :datetime="post.date">{{ post.date }}</time>
            <h3>{{ post.title }}</h3>
            <p>{{ post.description }}</p>
          </div>
          <span aria-hidden="true" class="folio-essay-arrow">↗</span>
        </NuxtLink>
      </li>
    </ul>
  </section>
</template>
