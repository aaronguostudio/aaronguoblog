<script setup>
import { syncRef, useLocalStorage } from '@vueuse/core'
import { useI18n } from 'vue-i18n'
import { siteMetaData } from './data'

const { locale } = useI18n()
const savedVideoSound = useLocalStorage('aaron-video-sound', false, {
  initOnMounted: true,
  writeDefaults: false,
})
syncRef(savedVideoSound, useVideoSound())

useHead({
  htmlAttrs: {
    lang: () => (locale.value === 'zh' ? 'zh-CN' : 'en'),
  },
  meta: () => siteMetaData,
  link: [
    {
      rel: 'alternate',
      type: 'application/rss+xml',
      title: 'Aaron Guo - RSS Feed',
      href: '/rss.xml',
    },
  ],
})
</script>

<template>
  <div class="min-h-dvh">
    <NuxtLoadingIndicator color="var(--folio-highlight, #627bd2)" />
    <NuxtLayout>
      <NuxtPage :key="locale" />
    </NuxtLayout>
  </div>
</template>

<style>
html.dark {
  color-scheme: dark;
}
</style>
