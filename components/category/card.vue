<script setup lang="ts">
interface Props {
  id: string
  title: string
  count: number
}

withDefaults(defineProps<Props>(), {
  id: '',
  title: 'No title available',
  count: 0,
})

const localePath = useLocalePath()
const { locale } = useI18n()
</script>

<template>
  <NuxtLink :to="localePath(`/categories/${id}`)" class="wr-topic">
    <h2>{{ title }}</h2>
    <span class="folio-meta">{{
      locale === 'zh' ? `${count} 篇` : `${count} ${count === 1 ? 'post' : 'posts'}`
    }}</span>
    <span aria-hidden="true" class="wr-arrow">↗</span>
  </NuxtLink>
</template>
