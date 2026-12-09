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
    class="skills-link inline-flex items-center justify-center rounded-full py-0.5 align-middle"
  >
    <span class="skills-tag">{{ t('navigation.skills') }}</span>
    <span class="sr-only">({{ t('navigation.opensInNewTab') }})</span>
  </a>
</template>

<style scoped>
.skills-tag {
  display: inline-flex;
  align-items: center;
  min-height: 1.375rem;
  padding-inline: 0.55rem;
  border: 1px solid color-mix(in srgb, var(--folio-highlight) 20%, var(--folio-rule));
  border-radius: inherit;
  background-color: color-mix(in srgb, var(--folio-highlight) 5%, var(--folio-bg));
  color: color-mix(in srgb, var(--folio-highlight) 30%, var(--folio-ink));
  font-size: 0.75rem;
  font-weight: 600;
  line-height: 1;
}
.skills-link:is(:hover, :focus-visible) .skills-tag {
  border-color: color-mix(in srgb, var(--folio-highlight) 55%, var(--folio-rule));
  background-color: color-mix(in srgb, var(--folio-highlight) 11%, var(--folio-bg));
}
@media (pointer: coarse) {
  .skills-link {
    min-width: 2.75rem;
    min-height: 2.75rem;
  }
}
</style>
