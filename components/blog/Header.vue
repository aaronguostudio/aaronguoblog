<script setup lang="ts">
import { getBlogCategoryLabel } from '~/utils/blog-taxonomy'
import { toIsoDate } from '~/utils/date'
import { essayDate } from '~/utils/writing'

// The top of an essay: a margin column with the date, topic, reading time and the
// video and audio links, beside the title and cover. The default slot sits under those links
// and holds the table of contents, which stays in view beside the whole essay. On phones the
// margin column folds into a line above the title and a line of links below it.
const { locale, t } = useI18n()
const localePath = useLocalePath()

interface Props {
  title: string
  /** Chinese titles arrive split at word boundaries so a line never breaks inside a word. */
  titlePhrases?: string[]
  image: string
  alt: string
  date: string
  updated?: string
  author?: string
  categories: Array<string>
  /** A kind shown after the date, such as "Note". */
  label?: string
  readMinutes?: number
  youtube?: string
  audio?: string
}

const props = withDefaults(defineProps<Props>(), {
  title: 'no-title',
  titlePhrases: () => [],
  image: '',
  alt: '',
  date: '',
  updated: '',
  author: 'Aaron Guo',
  categories: () => [],
  label: '',
  readMinutes: 0,
  youtube: undefined,
  audio: undefined,
})

const categoryLinks = computed(() =>
  props.categories.map((id) => ({ id, label: getBlogCategoryLabel(id, locale.value) })),
)
const isoDate = computed(() => toIsoDate(props.date)?.slice(0, 10) || '')
const displayDate = computed(() => essayDate(props.date, locale.value))
// A later revision date, shown only when it differs from the publication date.
const isoUpdated = computed(() => toIsoDate(props.updated)?.slice(0, 10) || '')
const displayUpdated = computed(() =>
  isoUpdated.value && isoUpdated.value !== isoDate.value
    ? essayDate(props.updated, locale.value)
    : '',
)
// The byline names a person; only Aaron's own posts link to the about page.
const isAaron = computed(() => !props.author || props.author === 'Aaron Guo')
const readTime = computed(() => {
  if (!props.readMinutes) return ''
  // A no-break space keeps the number with its unit.
  return locale.value === 'zh'
    ? `阅读约 ${props.readMinutes}\u00A0分钟`
    : `${props.readMinutes}\u00A0min read`
})
const phrases = computed(() => (props.titlePhrases.length ? props.titlePhrases : [props.title]))
</script>

<template>
  <header class="wr-head">
    <div class="wr-head-margin">
      <p class="wr-head-meta">
        <time v-if="displayDate" class="wr-head-date" :datetime="isoDate">{{ displayDate }}</time>
        <span v-if="displayUpdated">
          {{ t('portfolio.updated') }} <time :datetime="isoUpdated">{{ displayUpdated }}</time>
        </span>
        <NuxtLink v-if="isAaron" class="wr-quiet-link" rel="author" :to="localePath('/about')"
          >Aaron Guo</NuxtLink
        >
        <span v-else>{{ author }}</span>
        <span v-if="label">{{ label }}</span>
        <NuxtLink
          v-for="category in categoryLinks"
          :key="category.id"
          class="wr-quiet-link"
          :to="localePath(`/categories/${category.id}`)"
          >{{ category.label }}</NuxtLink
        >
        <span v-if="readTime">{{ readTime }}</span>
      </p>
      <BlogMediaLinks :youtube="youtube" :audio="audio" />
      <slot />
    </div>

    <h1 class="wr-head-title" :class="{ 'is-phrased': phrases.length > 1 }">
      <template v-for="(phrase, index) in phrases" :key="index"
        ><wbr v-if="index" />{{ phrase }}</template
      >
    </h1>

    <!-- The cover is the largest thing on first paint: load it first, resized for the column. -->
    <!-- verify-page-weight.mjs finds it by the wr-cover class. -->
    <NuxtImg
      v-if="image && image !== '#'"
      :src="image"
      :alt="alt"
      class="wr-cover"
      sizes="427:90vw 768:768px"
      loading="eager"
      fetchpriority="high"
      preload
    />
  </header>
</template>
