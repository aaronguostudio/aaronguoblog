<script setup lang="ts">
import { useI18n } from 'vue-i18n'

const { t, locale } = useI18n()
</script>

<template>
  <a
    :href="
      locale === 'zh' ? 'https://skills.aaronguo.com/?lang=zh' : 'https://skills.aaronguo.com/'
    "
    target="_blank"
    rel="noopener noreferrer"
    :title="t('navigation.opensInNewTab')"
    class="inline-flex items-center gap-1 whitespace-nowrap"
  >
    {{ t('navigation.skills') }}
    <span aria-hidden="true">↗</span>
    <span class="sr-only">({{ t('navigation.opensInNewTab') }})</span>
  </a>
</template>
