<script setup lang="ts">
import { getBlogCategoryLabel } from '~/utils/blog-taxonomy'
import { formatDate, formatISODate } from '~/utils/date'

const localePath = useLocalePath()
const { locale } = useI18n()

interface Props {
  title: string
  image: string
  alt: string
  description: string
  date: string
  categories: Array<string>
  tags: Array<string>
}

const props = withDefaults(defineProps<Props>(), {
  title: 'no-title',
  image: '#',
  alt: 'no-img',
  description: 'no description',
  date: 'no-date',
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
const displayDate = computed(() =>
  hasDate.value ? formatDate(props.date, locale.value === 'zh' ? 'zh-CN' : 'en-US') : '',
)
</script>

<template>
  <header class="wr-article-head">
    <p class="folio-meta wr-meta-row">
      <time v-if="hasDate" :datetime="isoDate">{{ displayDate }}</time>
      <NuxtLink
        v-for="category in categoryLinks"
        :key="category.id"
        class="wr-quiet-link"
        :to="localePath({ path: '/blogs', query: { categories: category.id } })"
      >
        {{ category.label }}
      </NuxtLink>
    </p>

    <h1 class="folio-title">{{ title }}</h1>

    <!-- Feature image, in its original colours, only when the post provides one -->
    <img v-if="image && image !== '#'" :src="image" :alt="alt" class="wr-cover" />
  </header>
</template>
