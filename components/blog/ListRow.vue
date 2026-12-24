<script setup lang="ts">
import { getBlogCategoryLabel } from '~/utils/blog-taxonomy'
import { writingListDate, writingMonthYear, type WritingEntry } from '~/utils/writing'

const props = defineProps<{
  entry: WritingEntry
  /** Chinese titles split at word boundaries, so a line never breaks inside a word. */
  titlePhrases?: string[]
  /** For lists that are not grouped by year: month and year instead of month and day. */
  showYear?: boolean
}>()

const { locale } = useI18n()
const localePath = useLocalePath()

const zh = computed(() => locale.value === 'zh')
const kindLabel = computed(() =>
  props.entry.kind === 'note' ? (zh.value ? '手记' : 'Note') : zh.value ? '文章' : 'Essay',
)
const categoryLabels = computed(() =>
  props.entry.categories.map((category) => getBlogCategoryLabel(category, locale.value)),
)
const phrases = computed(() =>
  props.titlePhrases && props.titlePhrases.length > 1 ? props.titlePhrases : [props.entry.title],
)
const listDate = computed(() =>
  props.showYear
    ? writingMonthYear(props.entry.date, locale.value)
    : writingListDate(props.entry.date, locale.value),
)
</script>

<template>
  <li class="wr-entry">
    <NuxtLink :to="localePath(entry.path)" class="wr-entry-link">
      <time v-if="listDate" class="wr-entry-date" :datetime="entry.date">{{ listDate }}</time>
      <span class="wr-entry-main">
        <span class="wr-entry-meta">
          <time v-if="listDate" class="wr-entry-date-inline" :datetime="entry.date">{{
            listDate
          }}</time>
          <span class="wr-entry-kind">{{ kindLabel }}</span>
          <span v-for="category in categoryLabels" :key="category">{{ category }}</span>
        </span>
        <h3 class="wr-entry-title" :class="{ 'is-phrased': phrases.length > 1 }">
          <template v-for="(phrase, index) in phrases" :key="index"
            ><wbr v-if="index" />{{ phrase }}</template
          >
        </h3>
        <span v-if="entry.excerpt" class="wr-entry-excerpt">{{ entry.excerpt }}</span>
      </span>
      <span class="wr-entry-thumb">
        <NuxtImg
          v-if="entry.image"
          :src="entry.image"
          width="160"
          densities="1x 2x"
          format="webp"
          loading="lazy"
          alt=""
        />
      </span>
    </NuxtLink>
  </li>
</template>
