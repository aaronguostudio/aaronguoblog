<script setup lang="ts">
interface Props {
  id: string
  title: string
  count: number
  base?: string
  heading?: string
}

withDefaults(defineProps<Props>(), {
  id: '',
  title: 'No title available',
  count: 0,
  base: '/categories',
  heading: 'h2',
})

const localePath = useLocalePath()
const { locale } = useI18n()
</script>

<template>
  <NuxtLink :to="localePath(`${base}/${id}`)" class="wr-topic">
    <component :is="heading" class="wr-topic-name">{{ title }}</component>
    <span class="folio-meta">{{
      locale === 'zh' ? `${count} 篇` : `${count} ${count === 1 ? 'post' : 'posts'}`
    }}</span>
    <span aria-hidden="true" class="wr-arrow">↗</span>
  </NuxtLink>
</template>
