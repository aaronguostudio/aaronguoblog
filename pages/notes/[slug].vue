<script setup lang="ts">
import { seoData } from '~/data'
import { formatNoteDate, formatNoteNumber } from '~/utils/notes'
import { useSeo } from '~/utils/seo'
import { useArticleJsonLd } from '~/utils/article-schema'

definePageMeta({
  name: 'notes-single',
})

const route = useRoute()
const { locale, t } = useI18n()
const localePath = useLocalePath()

const collection = computed(() => (locale.value === 'zh' ? 'notesZh' : 'notesEn'))
const normalizedRoutePath = computed(() => route.path.replace(/\/+$/, '') || '/')

const { data: note } = await useAsyncData(
  `builder-note-${normalizedRoutePath.value}`,
  () =>
    queryCollection(collection.value as 'notesEn' | 'notesZh')
      .path(normalizedRoutePath.value)
      .first(),
  { watch: [normalizedRoutePath] },
)

if (!note.value || (process.env.NODE_ENV === 'production' && note.value.published !== true)) {
  throw createError({ statusCode: 404, statusMessage: 'Note not found' })
}

const noteTitle = computed(() => note.value?.title || '')
const noteDescription = computed(() => note.value?.description || note.value?.summary || '')
const noteDate = computed(() => note.value?.date || '')
const noteTopics = computed(() => note.value?.topics || [])
const noteNumber = computed(() => formatNoteNumber(note.value?.number))
const socialImage = computed(() => note.value?.socialImage || note.value?.image || '/social/aaron-guo-midnight-v1.jpg')
const formattedDate = computed(() =>
  formatNoteDate(noteDate.value, locale.value === 'zh' ? 'zh-CN' : 'en-US'),
)
const canonicalUrl = computed(() => `${seoData.mySite}${normalizedRoutePath.value}`)
const xShareUrl = computed(() => {
  const url = new URL(canonicalUrl.value)
  url.searchParams.set('utm_source', 'x')
  url.searchParams.set('utm_medium', 'social')
  url.searchParams.set('utm_campaign', 'note')

  return url.toString()
})
const shareOnXUrl = computed(
  () =>
    `https://twitter.com/intent/tweet?text=${encodeURIComponent(noteTitle.value)}&url=${encodeURIComponent(xShareUrl.value)}`,
)
const shareOnLinkedInUrl = computed(
  () =>
    `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(canonicalUrl.value)}`,
)
const linkedInShareText = computed(() => {
  const opening = note.value?.hook || noteDescription.value

  return [opening, noteDescription.value]
    .filter((value, index, values) => Boolean(value) && values.indexOf(value) === index)
    .join('\n\n')
})

async function copyLinkedInCaption() {
  if (!import.meta.client || !navigator.clipboard?.writeText) return

  try {
    await navigator.clipboard.writeText(linkedInShareText.value)
  } catch {
    // The share link still works when a browser blocks clipboard access.
  }
}

useSeo({
  title: noteTitle.value,
  description: noteDescription.value,
  image: socialImage.value,
  imageAlt: note.value?.alt || noteTitle.value,
  url: normalizedRoutePath.value,
  type: 'article',
  publishedTime: noteDate.value ? `${noteDate.value}T00:00:00.000Z` : undefined,
  tags: noteTopics.value,
  locale: locale.value === 'zh' ? 'zh_CN' : 'en_US',
})

useArticleJsonLd(() =>
  note.value?.published === true
    ? {
        type: 'Article',
        path: normalizedRoutePath.value,
        locale: locale.value,
        headline: note.value.title,
        description: noteDescription.value,
        datePublished: noteDate.value,
        image: note.value.socialImage || note.value.image,
        keywords: noteTopics.value,
        breadcrumbs: [
          { name: 'Aaron Guo', path: localePath('/') },
          { name: t('navigation.notes'), path: localePath('/notes') },
        ],
      }
    : null,
)

const { useScrollDepthTracking } = useRybbitAnalytics()
useScrollDepthTracking(normalizedRoutePath.value)
</script>

<template>
  <main class="folio-page wr-page">
    <NuxtLink class="folio-back" :to="localePath('/notes')">
      <span aria-hidden="true">←</span> {{ t('notes.back') }}
    </NuxtLink>

    <article class="wr-note-page">
      <div class="folio-meta wr-note-margin">
        <span>{{ t('notes.noteLabel') }} {{ noteNumber }}</span>
        <NuxtLink class="wr-quiet-link" rel="author" :to="localePath('/about')">Aaron Guo</NuxtLink>
        <time :datetime="noteDate">{{ formattedDate }}</time>
        <span v-for="topic in noteTopics" :key="topic">{{ topic }}</span>
      </div>

      <div class="wr-note-main">
        <h1 class="folio-title">{{ noteTitle }}</h1>
        <p v-if="note?.hook" class="wr-note-lede">{{ note.hook }}</p>

        <figure v-if="note?.image">
          <NuxtImg
            :src="note.image"
            :alt="note.alt || noteTitle"
            width="1536"
            height="864"
            sizes="xs:100vw md:672px"
            format="webp"
            quality="82"
            preload
          />
        </figure>

        <div class="folio-prose wr-note-body prose prose-zinc max-w-none dark:prose-invert">
          <ContentRenderer v-if="note" :value="note" />
        </div>

        <footer class="wr-note-end">
          <p>{{ t('notes.closing') }}</p>
          <div class="wr-share">
            <a
              :href="shareOnXUrl"
              target="_blank"
              rel="noopener noreferrer"
              class="wr-link"
              :aria-label="t('notes.shareOnX')"
            >
              <Icon name="simple-icons:x" aria-hidden="true" />
              X
            </a>
            <a
              :href="shareOnLinkedInUrl"
              target="_blank"
              rel="noopener noreferrer"
              :title="t('notes.copyAndShareOnLinkedIn')"
              class="wr-link"
              :aria-label="t('notes.copyAndShareOnLinkedIn')"
              @click="copyLinkedInCaption"
            >
              <Icon name="mdi:linkedin" aria-hidden="true" />
              LinkedIn
              <Icon name="heroicons:clipboard-document" aria-hidden="true" />
            </a>
          </div>
        </footer>
      </div>
    </article>
  </main>
</template>

<style src="~/assets/css/folio-writing.css"></style>
