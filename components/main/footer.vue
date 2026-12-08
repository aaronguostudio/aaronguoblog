<script setup lang="ts">
import { seoData, socialLinks } from '~/data'

const { t, locale } = useI18n()
const localePath = useLocalePath()
</script>

<template>
  <footer class="folio-footer folio-frame">
    <div class="folio-contact">
      <h2>{{ t('portfolio.contact') }}</h2>
      <i18n-t keypath="portfolio.contactText" tag="p" scope="global">
        <template #email
          ><a :href="'mailto:' + seoData.mailAddress">{{ t('portfolio.email') }}</a></template
        >
        <template #linkedin><a :href="socialLinks.linkedinLink">LinkedIn</a></template>
      </i18n-t>
    </div>
    <div class="folio-colophon">
      <span>© Aaron Guo</span>
      <nav :aria-label="t('portfolio.siteLinks')">
        <NuxtLink :to="localePath('/notes')">{{ t('navigation.notes') }}</NuxtLink>
        <NuxtLink :to="localePath('/videos')">{{ t('navigation.videos') }}</NuxtLink>
        <NuxtLink :to="localePath('/signal')">Signal</NuxtLink>
        <NuxtLink :to="localePath('/learn')">{{ t('navigation.learn') }}</NuxtLink>
        <a href="https://skills.aaronguo.com">Skills</a>
        <NuxtLink
          :to="localePath('/subscribe')"
          data-rybbit-event="subscribe_click"
          data-rybbit-prop-location="footer"
          >{{ t('footer.subscribe') }}</NuxtLink
        >
        <a :href="locale === 'zh' ? '/zh/rss.xml' : '/rss.xml'">RSS</a>
        <ClientOnly><VoiceAaronAssistant class="folio-voice" /></ClientOnly>
      </nav>
    </div>
  </footer>
</template>
