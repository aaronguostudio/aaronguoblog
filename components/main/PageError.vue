<script setup lang="ts">
const props = withDefaults(defineProps<{ status?: number; path?: string }>(), {
  status: 404,
  path: '',
})
const { locale } = useI18n()
const chinese = computed(() =>
  props.path ? /^\/zh(?:\/|$)/.test(props.path) : locale.value === 'zh',
)
const home = computed(() => (chinese.value ? '/zh' : '/'))
const title = computed(() =>
  props.status === 404
    ? chinese.value
      ? '这一页找不到了。'
      : 'Page not found.'
    : chinese.value
      ? '这一页暂时无法打开。'
      : 'This page could not be loaded.',
)
useHead(() => ({ title: title.value, meta: [{ name: 'robots', content: 'noindex' }] }))
</script>

<template>
  <main class="folio-page">
    <header class="folio-page-head">
      <p class="folio-meta mb-4">{{ status }}</p>
      <h1 class="folio-title">{{ title }}</h1>
    </header>
    <div class="flex flex-wrap gap-8 py-8">
      <a :href="home" class="folio-text-link"
        >{{ chinese ? '回到首页' : 'Back to the homepage' }} →</a
      >
      <a :href="chinese ? '/zh/blogs' : '/blogs'" class="folio-text-link"
        >{{ chinese ? '浏览写作' : 'Browse writing' }} →</a
      >
    </div>
  </main>
</template>
