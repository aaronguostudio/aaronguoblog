<script setup lang="ts">
import { seoData } from '~/data'
import { smartQuotes } from '~/utils/markdown/smart-quotes'
import { bodyText, chinesePhrases, readingMinutes } from '~/utils/writing'
import { useSeo } from '~/utils/seo'
import { useArticleJsonLd } from '~/utils/article-schema'

definePageMeta({
  name: 'notes-single',
})

const route = useRoute()
const { locale, t } = useI18n()
const localePath = useLocalePath()
const switchLocalePath = useSwitchLocalePath()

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
// Search and share text: frontmatter `seo.description`, which Nuxt Content fills from `description`.
const noteSeoDescription = computed(() => note.value?.seo?.description || noteDescription.value)
const noteDate = computed(() => note.value?.date || '')
const noteTopics = computed(() => note.value?.topics || [])
const socialImage = computed(() => note.value?.socialImage || note.value?.image || '/social/aaron-guo-midnight-v1.jpg')
// Notes use the essay template: the margin column, the 36rem measure, the same end.
const readMinutes = computed(() => readingMinutes(bodyText(note.value?.body)))
const otherLocale = computed(() => (locale.value === 'zh' ? 'en' : 'zh'))
const { data: translationExists } = await useAsyncData(
  `builder-note-translation-${normalizedRoutePath.value}`,
  async () => {
    const slug = normalizedRoutePath.value.split('/').pop()
    const other = await queryCollection(otherLocale.value === 'zh' ? 'notesZh' : 'notesEn')
      .path(otherLocale.value === 'zh' ? `/zh/notes/${slug}` : `/notes/${slug}`)
      .select('path', 'published')
      .first()
    return Boolean(other) && (process.env.NODE_ENV !== 'production' || other?.published === true)
  },
  { watch: [normalizedRoutePath] },
)
const translation = computed(() =>
  translationExists.value
    ? {
        to: switchLocalePath(otherLocale.value),
        lang: otherLocale.value,
        label: otherLocale.value === 'zh' ? '中文版' : 'English',
      }
    : null,
)
const { data: titlePhrases } = await useAsyncData(
  `builder-note-title-${normalizedRoutePath.value}`,
  async () => (locale.value === 'zh' && note.value?.title ? chinesePhrases(note.value.title) : []),
  { watch: [normalizedRoutePath] },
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
  description: noteSeoDescription.value,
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
        description: noteSeoDescription.value,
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
    <article class="wr-article wr-note-article">
      <BlogHeader
        :title="smartQuotes(noteTitle)"
        :title-phrases="titlePhrases || []"
        :image="note?.image || ''"
        :alt="note?.alt || noteTitle"
        :date="noteDate"
        :categories="[]"
        :label="t('notes.noteLabel')"
        :read-minutes="readMinutes"
        :translation="translation"
      />

      <div class="wr-article-grid">
        <div class="wr-article-main">
          <p v-if="note?.hook" class="wr-note-lede">{{ smartQuotes(note.hook) }}</p>
          <div class="folio-prose wr-body prose prose-zinc max-w-none dark:prose-invert">
            <ContentRenderer v-if="note" :value="note" />
          </div>

          <footer class="wr-after">
            <p class="wr-after-name folio-signature" lang="en">Aaron Guo</p>
            <p class="wr-after-line">{{ t('notes.closing') }}</p>
            <div class="wr-after-actions">
              <a
                :href="shareOnXUrl"
                target="_blank"
                rel="noopener noreferrer"
                class="wr-after-link"
                :aria-label="t('notes.shareOnX')"
              >
                <Icon name="simple-icons:x" aria-hidden="true" />
                <span class="wr-after-link-text">X</span>
              </a>
              <a
                :href="shareOnLinkedInUrl"
                target="_blank"
                rel="noopener noreferrer"
                :title="t('notes.copyAndShareOnLinkedIn')"
                class="wr-after-link"
                :aria-label="t('notes.copyAndShareOnLinkedIn')"
                @click="copyLinkedInCaption"
              >
                <Icon name="mdi:linkedin" aria-hidden="true" />
                <span class="wr-after-link-text">LinkedIn</span>
              </a>
            </div>
          </footer>
        </div>
      </div>
    </article>
  </main>
</template>

<style src="~/assets/css/folio-writing.css"></style>
