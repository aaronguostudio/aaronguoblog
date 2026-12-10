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
    class="skills-link"
  >
    <span lang="en">{{ t('navigation.skills') }}</span><MainExternalMark :size="11" />
    <span class="sr-only">({{ t('navigation.opensInNewTab') }})</span>
  </a>
</template>

<style scoped>
.skills-link {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  min-height: 2.75rem;
}
.skills-link :deep(.folio-external) {
  stroke-width: 1.4;
}
</style>
