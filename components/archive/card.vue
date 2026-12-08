<script lang="ts" setup>
import { getBlogCategoryLabel } from '~/utils/blog-taxonomy'
import { formatISODate } from '~/utils/date'

interface Props {
  path?: string
  title?: string
  date?: string
  description?: string
  image?: string
  alt?: string
  ogImage?: string
  categories?: Array<string>
  tags?: Array<string>
  published?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  path: '/',
  title: 'no-title',
  date: '',
  description: '',
  image: '',
  alt: '',
  ogImage: '/blogs-img/blog.jpg',
  categories: () => [],
  tags: () => [],
  published: false,
})

const localePath = useLocalePath()
const { locale } = useI18n()

const categoryLabels = computed(() =>
  props.categories.map((category) => getBlogCategoryLabel(category, locale.value)),
)

// Frontmatter placeholders such as "not-date-available" carry no year and are not shown.
const isoDate = computed(() => (/\d{4}/.test(props.date) ? formatISODate(props.date) : ''))

// Content paths (/blogs/en/slug) become public ones (/blogs/slug) before the locale prefix.
const blogPath = computed(() => localePath(props.path.replace(/\/blogs\/(en|zh)\//, '/blogs/')))
</script>

<template>
  <article class="wr-row" :class="{ 'has-cover': image }">
    <NuxtLink :to="blogPath" class="wr-row-link">
      <NuxtImg
        v-if="image"
        class="wr-thumb"
        :src="image"
        width="132"
        height="91"
        densities="1x 2x"
        fit="cover"
        format="webp"
        loading="lazy"
        alt=""
      />
      <div>
        <p class="folio-meta wr-meta-row">
          <time v-if="isoDate" :datetime="isoDate">{{ isoDate }}</time>
          <span v-if="categoryLabels.length">{{ categoryLabels.join(' · ') }}</span>
        </p>
        <h2>{{ title }}</h2>
        <p v-if="description" class="wr-row-deck">{{ description }}</p>
      </div>
      <span aria-hidden="true" class="wr-arrow">↗</span>
    </NuxtLink>
  </article>
</template>
