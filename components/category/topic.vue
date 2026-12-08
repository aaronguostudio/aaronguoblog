<script setup lang="ts">
import { getBlogCategoryLabel, normalizeBlogCategoryId } from '~/utils/blog-taxonomy'

const { locale, t } = useI18n()
const localePath = useLocalePath()

const route = useRoute()

// Take category from route params and display the canonical label.
const category = computed(() => {
  const name = route.params.category || ''
  let strName = ''

  if (Array.isArray(name)) strName = name.at(0) || ''
  else strName = name

  const categoryId = normalizeBlogCategoryId(strName)
  return categoryId ? getBlogCategoryLabel(categoryId, locale.value) : strName
})
</script>

<template>
  <header class="folio-page-head">
    <NuxtLink class="folio-back" :to="localePath('/categories')">
      <span aria-hidden="true">←</span> {{ t('categories.title') }}
    </NuxtLink>
    <h1 class="folio-title">{{ category }}</h1>
  </header>
</template>
