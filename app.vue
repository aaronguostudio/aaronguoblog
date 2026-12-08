<script setup>
import { syncRef, useLocalStorage } from '@vueuse/core'
import { useI18n } from 'vue-i18n'
import { seoData } from './data'

const { locale } = useI18n()
const route = useRoute()
const switchLocalePath = useSwitchLocalePath()
const defaultImage = new URL('/social/aaron-guo-midnight-v1.jpg', seoData.mySite).href
const savedVideoSound = useLocalStorage('aaron-video-sound', false, {
  initOnMounted: true,
  writeDefaults: false,
})
syncRef(savedVideoSound, useVideoSound())

useHead(() => {
  const canonical = new URL(route.path, seoData.mySite).href
  const translations = []
  for (const [code, hreflang] of [
    ['en', 'en-US'],
    ['zh', 'zh-CN'],
  ]) {
    const path = switchLocalePath(code)?.split(/[?#]/)[0]
    if (!path) continue
    const href = new URL(path, seoData.mySite).href
    translations.push({ rel: 'alternate', hreflang, href })
    if (code === 'en') translations.push({ rel: 'alternate', hreflang: 'x-default', href })
  }
  return {
    htmlAttrs: { lang: locale.value === 'zh' ? 'zh-CN' : 'en-US' },
    meta: [
      { property: 'og:site_name', content: 'Aaron Guo' },
      { property: 'og:type', content: 'website' },
      { property: 'og:image', content: defaultImage },
      { property: 'og:url', content: canonical },
      { property: 'og:locale', content: locale.value === 'zh' ? 'zh_CN' : 'en_US' },
      { name: 'twitter:url', content: canonical },
      { name: 'twitter:site', content: seoData.twitterHandle },
      { name: 'twitter:image', content: defaultImage },
      { name: 'twitter:card', content: 'summary_large_image' },
    ],
    link: [
      { rel: 'canonical', href: canonical },
      ...translations,
      {
        rel: 'alternate',
        type: 'application/rss+xml',
        title: 'Aaron Guo · RSS',
        href: locale.value === 'zh' ? '/zh/rss.xml' : '/rss.xml',
      },
    ],
  }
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
