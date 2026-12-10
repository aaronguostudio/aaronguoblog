<script setup lang="ts">
import { seoData, socialLinks } from '~/data'

const { t, locale } = useI18n()
const localePath = useLocalePath()
const route = useRoute()
// The About page ends with its own contact block, so the footer does not repeat it there.
const showContact = computed(() => !/^(\/zh)?\/about\/?$/.test(route.path))
const year = new Date().getFullYear()
</script>

<template>
  <footer class="folio-footer folio-frame" :class="{ 'is-compact': !showContact }">
    <div v-if="showContact" class="folio-contact">
      <h2>{{ t('portfolio.contact') }}</h2>
      <i18n-t keypath="portfolio.contactText" tag="p" scope="global">
        <template #email
          ><a :href="'mailto:' + seoData.mailAddress">{{ t('portfolio.email') }}</a></template
        >
        <template #linkedin
          ><a :href="socialLinks.linkedinLink" class="folio-out"
            >LinkedIn<MainExternalMark :size="10" :label="t('portfolio.opensLinkedIn')" /></a
        ></template>
      </i18n-t>
    </div>
    <div class="folio-colophon">
      <nav :aria-label="t('portfolio.siteLinks')">
        <NuxtLink :to="localePath('/signal')">{{ t('navigation.signal') }}</NuxtLink>
        <NuxtLink :to="localePath('/videos')">{{ t('navigation.videos') }}</NuxtLink>
        <NuxtLink :to="localePath('/notes')">{{ t('navigation.notes') }}</NuxtLink>
        <NuxtLink :to="localePath('/learn')">{{ t('navigation.learn') }}</NuxtLink>
        <MainSkillsLink />
        <NuxtLink
          :to="localePath('/subscribe')"
          data-rybbit-event="subscribe_click"
          data-rybbit-prop-location="footer"
          >{{ t('footer.subscribe') }}</NuxtLink
        >
        <a :href="locale === 'zh' ? '/zh/rss.xml' : '/rss.xml'">RSS</a>
        <ClientOnly><VoiceAaronAssistant class="folio-voice" /></ClientOnly>
      </nav>
      <p>© {{ year }} Aaron Guo</p>
    </div>
  </footer>
</template>
