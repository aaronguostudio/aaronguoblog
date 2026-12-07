<script lang="ts" setup>
import { seoData } from '~/data'

definePageMeta({ layout: 'portfolio', pageTransition: false })
const { t } = useI18n()
const socialImageUrl = new URL('/social/aaron-guo-midnight-v1.jpg', seoData.mySite).href
const socialImageAlt = 'Aaron Guo — a blue glass sphere and lavender triangle on a dark background.'

useHead(() => ({
  title: t('navigation.home'),
  meta: [
    { name: 'description', content: t('portfolio.meta') },
    { property: 'og:description', content: t('portfolio.meta') },
    { property: 'og:image', content: socialImageUrl },
    { property: 'og:image:type', content: 'image/jpeg' },
    { property: 'og:image:width', content: '1200' },
    { property: 'og:image:height', content: '630' },
    { property: 'og:image:alt', content: socialImageAlt },
    { name: 'twitter:card', content: 'summary_large_image' },
    { name: 'twitter:description', content: t('portfolio.meta') },
    { name: 'twitter:image', content: socialImageUrl },
    { name: 'twitter:image:alt', content: socialImageAlt },
  ],
}))
</script>

<template>
  <div>
    <main class="folio-frame folio-main">
      <MainHero />
      <MainBuild />
      <MainWriting />
      <MainNotes />
    </main>
    <MainPortfolioFooter />
  </div>
</template>
