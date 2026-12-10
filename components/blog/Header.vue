<script setup lang="ts">
import { getBlogCategoryLabel } from '~/utils/blog-taxonomy'
import { formatDate, formatISODate } from '~/utils/date'

const localePath = useLocalePath()
const { locale, t } = useI18n()

interface Props {
  title: string
  image: string
  alt: string
  description: string
  date: string
  updated?: string
  author?: string
  categories: Array<string>
  tags: Array<string>
}

const props = withDefaults(defineProps<Props>(), {
  title: 'no-title',
  image: '#',
  alt: 'no-img',
  description: 'no description',
  date: 'no-date',
  updated: '',
  author: 'Aaron Guo',
  categories: () => [],
  tags: () => [],
})

const categoryLinks = computed(() =>
  props.categories.map((category) => ({
    id: category,
    label: getBlogCategoryLabel(category, locale.value),
  })),
)

// Frontmatter placeholders such as "not-date-available" carry no year and are not shown.
const hasDate = computed(() => /\d{4}/.test(props.date))
const isoDate = computed(() => (hasDate.value ? formatISODate(props.date) : ''))
const dateLocale = computed(() => (locale.value === 'zh' ? 'zh-CN' : 'en-US'))
const displayDate = computed(() => (hasDate.value ? formatDate(props.date, dateLocale.value) : ''))
// A later revision date, shown only when it differs from the publication date.
const isoUpdated = computed(() =>
  /\d{4}/.test(props.updated || '') ? formatISODate(props.updated as string) : '',
)
const displayUpdated = computed(() =>
  isoUpdated.value && isoUpdated.value !== isoDate.value
    ? formatDate(props.updated as string, dateLocale.value)
    : '',
)
// The byline names a person; only Aaron's own posts link to the about page.
const isAaron = computed(() => !props.author || props.author === 'Aaron Guo')
</script>

<template>
  <header class="wr-article-head">
    <p class="folio-meta wr-meta-row">
      <NuxtLink v-if="isAaron" class="wr-quiet-link" rel="author" :to="localePath('/about')">
        Aaron Guo
      </NuxtLink>
      <span v-else>{{ author }}</span>
      <time v-if="hasDate" :datetime="isoDate">{{ displayDate }}</time>
      <span v-if="displayUpdated">
        {{ t('portfolio.updated') }} <time :datetime="isoUpdated">{{ displayUpdated }}</time>
      </span>
      <NuxtLink
        v-for="category in categoryLinks"
        :key="category.id"
        class="wr-quiet-link"
        :to="localePath(`/categories/${category.id}`)"
      >
        {{ category.label }}
      </NuxtLink>
    </p>

    <h1 class="folio-title">{{ title }}</h1>

    <!-- Feature image, in its original colours, only when the post provides one -->
    <!-- The cover is the largest thing on first paint: load it first, resized for the column. -->
    <NuxtImg
      v-if="image && image !== '#'"
      :src="image"
      :alt="alt"
      class="wr-cover"
      sizes="xs:100vw md:768px"
      loading="eager"
      fetchpriority="high"
      preload
    />
  </header>
</template>
