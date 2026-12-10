<script setup lang="ts">
import { getBlogCategoryLabel } from '~/utils/blog-taxonomy'
import { toIsoDate } from '~/utils/date'
import { essayDate } from '~/utils/writing'

// The top of an essay: a margin column with the date, topic, reading time and the
// other-language and video links, beside the title and cover. On phones the margin
// column folds into a line above the title and a line of links below it.
const { locale } = useI18n()

interface Props {
  title: string
  /** Chinese titles arrive split at word boundaries so a line never breaks inside a word. */
  titlePhrases?: string[]
  image: string
  alt: string
  date: string
  categories: Array<string>
  /** A kind shown after the date, such as "Note". */
  label?: string
  readMinutes?: number
  youtube?: string
  audio?: string
  translation?: { to: string; label: string; lang: string } | null
}

const props = withDefaults(defineProps<Props>(), {
  title: 'no-title',
  titlePhrases: () => [],
  image: '',
  alt: '',
  date: '',
  categories: () => [],
  label: '',
  readMinutes: 0,
  youtube: undefined,
  audio: undefined,
  translation: null,
})

const categoryLabels = computed(() =>
  props.categories.map((category) => getBlogCategoryLabel(category, locale.value)),
)
const isoDate = computed(() => toIsoDate(props.date)?.slice(0, 10) || '')
const displayDate = computed(() => essayDate(props.date, locale.value))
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
        <span v-if="label">{{ label }}</span>
        <span v-for="category in categoryLabels" :key="category">{{ category }}</span>
        <span v-if="readTime">{{ readTime }}</span>
      </p>
      <BlogMediaLinks :translation="translation" :youtube="youtube" :audio="audio" />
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
      sizes="xs:100vw md:816px"
      loading="eager"
      fetchpriority="high"
      preload
    />
  </header>
</template>
