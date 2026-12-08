<script setup lang="ts">
const localePath = useLocalePath()
const { locale, t } = useI18n()

const copy = computed(() =>
  locale.value === 'zh'
    ? { title: '暂无文章', back: '查看全部文章' }
    : { title: 'No Post Available', back: 'Browse all writing' },
)
</script>

<template>
  <div class="wr-empty">
    <h2 class="folio-section-title">{{ copy.title }}</h2>
    <p>
      <NuxtLink class="wr-link" :to="localePath('/blogs')">{{ copy.back }}</NuxtLink>
      ·
      <NuxtLink class="wr-link" :to="localePath('/')">{{ t('navigation.home') }}</NuxtLink>
    </p>
  </div>
</template>
