<script setup lang="ts">
import { socialLinks } from '~/data'
import { youtubeChannels } from '~/data/channels'

const { t } = useI18n()
const localePath = useLocalePath()
const filmChannel = youtubeChannels.find((channel) => channel.id === 'visual-and-sound')!
</script>

<template>
  <section class="folio-hero" aria-labelledby="folio-name">
    <div class="folio-intro">
      <p class="folio-greeting">{{ t('portfolio.intro') }}</p>
      <h1 id="folio-name">Aaron <em>Guo</em></h1>
      <i18n-t keypath="portfolio.bio" tag="p" class="folio-bio" scope="global">
        <template #drums
          ><a :href="socialLinks.youtubeLink">{{ t('portfolio.drums') }}</a></template
        >
        <template #films
          ><a :href="filmChannel.url">{{ t('portfolio.films') }}</a></template
        >
      </i18n-t>
      <div class="folio-now">
        <span class="folio-now-label"><i aria-hidden="true" />{{ t('portfolio.now') }}</span>
        <i18n-t keypath="portfolio.current" tag="p" scope="global">
          <template #vinci><NuxtLink :to="localePath('/build/vinci')">Vinci</NuxtLink></template>
        </i18n-t>
      </div>
    </div>
    <img
      class="folio-still"
      src="/portfolio/studio.webp"
      width="1080"
      height="720"
      alt=""
      fetchpriority="high"
    />
  </section>
</template>
