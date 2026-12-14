<script setup lang="ts">
import { sortBlogPosts } from '~/utils/blog-order'
import { BLOG_LIST_FIELDS, blogCollectionFor } from '~/utils/content-fields'
import { formatISODate } from '~/utils/date'
import { formatListDate, mergeWriting, type HomeWritingItem } from '~/utils/home-feed'
import { smartQuotes } from '~/utils/markdown/smart-quotes'
import { prepareNotes } from '~/utils/notes'
import { extractBlogPostMeta } from '~/utils/type-guards'

const { locale, t } = useI18n()
const localePath = useLocalePath()
const language = blogCollectionFor(locale.value)
const notesCollection = language === 'zh' ? 'notesZh' : 'notesEn'

// One featured entry and seven rows, essays and notes together, newest first.
const { data } = await useAsyncData('portfolio-writing-' + language, async () => {
  const [entries, noteEntries] = await Promise.all([
    queryCollection(language)
      .select(...BLOG_LIST_FIELDS)
      .limit(1000)
      .all(),
    queryCollection(notesCollection)
      .where('published', '=', true)
      .select('path', 'title', 'description', 'summary', 'hook', 'date', 'published')
      .all(),
  ])
  const essays = sortBlogPosts(
    entries.flatMap((entry) => {
      const { published, date, image } = extractBlogPostMeta(entry)
      if (!published) return []
      return [
        {
          sourceId: entry.id,
          kind: 'essay' as const,
          date: formatISODate(date),
          path: entry.path.replace(/^\/blogs\/(en|zh)\//, '/blogs/'),
          image,
          title: smartQuotes(entry.title),
          description: smartQuotes(entry.description),
        },
      ]
    }),
  ).map(({ sourceId: _sourceId, ...essay }): HomeWritingItem => essay)
  const notes = prepareNotes(noteEntries).map(
    (note): HomeWritingItem => ({
      kind: 'note',
      date: formatISODate(note.date),
      path: note.path,
      title: smartQuotes(note.title),
      description: smartQuotes(note.summary || note.description),
    }),
  )
  return {
    items: mergeWriting(essays, notes, 8),
    essayCount: essays.length,
    noteCount: notes.length,
  }
})

const featured = computed(() => data.value?.items[0])
const rows = computed(() => data.value?.items.slice(1) ?? [])
const year = computed(() => Number(featured.value?.date.slice(0, 4)) || undefined)
const kindLabel = (item: HomeWritingItem) =>
  t(item.kind === 'note' ? 'portfolio.noteLabel' : 'portfolio.essayLabel')
const shortDate = (item: HomeWritingItem) => formatListDate(item.date, locale.value, year.value)
</script>

<template>
  <section
    v-if="featured"
    id="writing"
    class="folio-reading"
    aria-labelledby="folio-writing-heading"
  >
    <div class="folio-reading-head">
      <h2 id="folio-writing-heading">{{ t('navigation.blogs') }}</h2>
      <p>{{ t('portfolio.writingDeck') }}</p>
      <nav :aria-label="t('portfolio.writingArchives')">
        <NuxtLink class="folio-more" :to="localePath({ path: '/blogs', query: { type: 'essays' } })">
          {{ t('portfolio.allEssays', { count: data?.essayCount ?? 0 }) }}
        </NuxtLink>
        <NuxtLink
          v-if="data?.noteCount"
          class="folio-more"
          :to="localePath({ path: '/blogs', query: { type: 'notes' } })"
        >
          {{ t('portfolio.allNotesCount', { count: data.noteCount }) }}
        </NuxtLink>
      </nav>
    </div>
    <div class="folio-reading-list">
      <NuxtLink
        class="folio-featured"
        :class="{ 'has-cover': featured.image }"
        :data-kind="featured.kind"
        :to="localePath(featured.path)"
      >
        <NuxtImg
          v-if="featured.image"
          class="folio-featured-cover"
          :src="featured.image"
          width="300"
          height="188"
          sizes="xs:100vw md:300px"
          densities="1x 2x"
          format="webp"
          loading="lazy"
          alt=""
        />
        <div>
          <p class="folio-meta">
            <span>{{ kindLabel(featured) }}</span>
            <time :datetime="featured.date">{{ shortDate(featured) }}</time>
          </p>
          <h3>{{ featured.title }}</h3>
          <p class="folio-featured-text">{{ featured.description }}</p>
        </div>
      </NuxtLink>
      <ul class="folio-rows" role="list">
        <li v-for="post in rows" :key="post.path">
          <NuxtLink class="folio-row" :data-kind="post.kind" :to="localePath(post.path)">
            <time :datetime="post.date">{{ shortDate(post) }}</time>
            <span class="folio-row-kind">{{ kindLabel(post) }}</span>
            <span class="folio-row-title">{{ post.title }}</span>
          </NuxtLink>
        </li>
      </ul>
    </div>
    <div class="folio-reading-signup">
      <div>
        <h3>{{ t('newsletter.name') }}</h3>
        <p>{{ t('newsletter.invite') }}</p>
      </div>
      <NewsletterSignup location="home_writing" />
    </div>
  </section>
</template>
