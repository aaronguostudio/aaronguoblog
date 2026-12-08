<script lang="ts" setup>
import { useI18n } from 'vue-i18n'
import { sortByDate } from '~/utils/date'
import { extractBlogPostMeta } from '~/utils/type-guards'

const { t, locale } = useI18n()
const localePath = useLocalePath()

useHead({
  title: t('playbooks.title'),
  meta: [
    {
      name: 'description',
      content: t('playbooks.description'),
    },
  ],
})

// Generate OG Image
defineOgImageComponent('About', {
  headline: 'Playbooks 📚',
  title: t('playbooks.title'),
  description: t('playbooks.description'),
})

/**
 * Query blog posts and filter for playbooks
 */
const { data } = await useAsyncData('playbooks', () =>
  Promise.all([queryCollection('en').all(), queryCollection('zh').all()]),
)

/**
 * Format and filter playbook data
 */
const playbooksData = computed(() => {
  if (!data.value) return []

  const localeIndex = locale.value === 'en' ? 0 : 1
  const posts = data.value[localeIndex]

  const formattedPosts = posts.map((article) => {
    const meta = extractBlogPostMeta(article)
    const contentPath = article.path
    const blogSlug = contentPath.replace(`/blogs/${locale.value}/`, '')
    const localePath = locale.value === 'en' ? `/blogs/${blogSlug}` : `/zh/blogs/${blogSlug}`

    return {
      path: localePath,
      title: article.title || meta.title,
      description: article.description || meta.description,
      image: meta.image,
      alt: meta.alt,
      ogImage: meta.ogImage,
      date: meta.date,
      tags: meta.tags,
      topics: meta.topics,
      published: meta.published,
      featured: meta.featured,
    }
  })

  // Filter for featured posts (these are our playbooks for now)
  const playbooks = formattedPosts.filter((post) => post.featured)

  // Filter out unpublished in production
  const publishedPlaybooks =
    process.env.NODE_ENV === 'production' ? playbooks.filter((post) => post.published) : playbooks

  return sortByDate(publishedPlaybooks, 'date')
})
</script>

<template>
  <main class="folio-page">
    <header class="folio-page-head">
      <h1 class="folio-title">{{ t('playbooks.title') }}</h1>
      <p class="folio-deck">{{ t('playbooks.description') }}</p>
    </header>
    <div v-if="playbooksData.length" class="playbook-list">
      <NuxtLink v-for="playbook in playbooksData" :key="playbook.path" :to="playbook.path">
        <img
          v-if="playbook.image"
          :src="playbook.image"
          alt=""
          loading="lazy"
          width="240"
          height="160"
        />
        <div>
          <time class="folio-meta" :datetime="playbook.date">{{ playbook.date }}</time>
          <h2>{{ playbook.title }}</h2>
          <p>{{ playbook.description }}</p>
          <small v-if="playbook.topics?.length">{{
            playbook.topics.slice(0, 2).join(' · ')
          }}</small>
        </div>
        <span aria-hidden="true">↗</span>
      </NuxtLink>
    </div>
    <div v-else class="playbook-empty">
      <h2 class="folio-section-title">{{ t('playbooks.comingSoon') }}</h2>
      <p class="folio-deck">{{ t('playbooks.comingSoonDescription') }}</p>
      <NuxtLink class="folio-text-link mt-6" :to="localePath('/blogs')"
        >{{ t('playbooks.browseWriting') }} →</NuxtLink
      >
    </div>
  </main>
</template>
<style scoped>
.playbook-list a {
  display: flex;
  gap: clamp(1rem, 3vw, 2.4rem);
  align-items: center;
  padding-block: 1.6rem;
  border-bottom: 1px solid var(--folio-rule);
}
.playbook-list img {
  width: clamp(4.5rem, 17%, 11rem);
  aspect-ratio: 1.5;
  object-fit: cover;
  border-radius: 0.35rem;
}
.playbook-list h2 {
  font-size: clamp(1.1rem, 2.1vw, 1.55rem);
  font-weight: 600;
  line-height: 1.25;
  letter-spacing: -0.04em;
  margin-block: 0.35rem;
}
.playbook-list p,
.playbook-list small,
.playbook-list a > span {
  color: var(--folio-soft);
}
.playbook-list small {
  display: block;
  margin-top: 0.55rem;
}
.playbook-list a > span {
  margin-inline-start: auto;
}
.playbook-list a:hover h2 {
  color: var(--folio-highlight);
}
.playbook-empty {
  padding-block: 3rem;
}
</style>
