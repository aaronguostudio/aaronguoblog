<script setup lang="ts">
const { locale } = useI18n()
const switchLocalePath = useSwitchLocalePath()
const colorMode = useColorMode()
const emit = defineEmits<{ select: [] }>()
const languages = [
  { code: 'en', label: 'EN', name: 'Switch to English' },
  { code: 'zh', label: '中', name: 'Switch to Chinese' },
] as const

function toggleColorMode() {
  colorMode.preference = colorMode.value === 'dark' ? 'light' : 'dark'
}
</script>

<template>
  <div
    class="header-preferences"
    role="group"
    :aria-label="locale === 'zh' ? '显示设置' : 'Display settings'"
  >
    <NuxtLink
      prefetch-on="interaction"
      v-for="language in languages"
      :key="language.code"
      :to="switchLocalePath(language.code)"
      :aria-label="language.name"
      :hreflang="language.code"
      class="language-choice"
      @click="emit('select')"
    >
      <span :lang="language.code">{{ language.label }}</span>
    </NuxtLink>

    <button
      type="button"
      class="color-toggle"
      :aria-label="locale === 'zh' ? '切换深浅模式' : 'Toggle dark mode'"
      @click="toggleColorMode"
    >
      <Icon name="heroicons:sun" class="mode-sun" aria-hidden="true" />
      <Icon name="heroicons:moon" class="mode-moon" aria-hidden="true" />
    </button>
  </div>
</template>

<style scoped>
.header-preferences {
  display: inline-flex;
  align-items: center;
  color: var(--folio-soft, var(--muted-foreground));
}
.language-choice,
.color-toggle {
  display: inline-grid;
  position: relative;
  place-items: center;
  width: 1.95rem;
  height: 2.25rem;
  padding: 0;
  color: inherit;
  background: transparent;
}
.language-choice {
  font-size: 0.72rem;
  line-height: 1;
  font-weight: 550;
  letter-spacing: 0.025em;
  text-decoration: none;
}
.language-choice[aria-current='page'],
.language-choice:hover,
.color-toggle:hover {
  color: var(--folio-ink, var(--foreground));
}
.language-choice[aria-current='page'] span::after {
  content: '';
  display: block;
  width: 0.68rem;
  height: 1px;
  position: absolute;
  bottom: 0.45rem;
  left: 50%;
  transform: translateX(-50%);
  background: currentColor;
}
.color-toggle {
  margin-inline-start: 0.4rem;
  font-size: 1rem;
}
.color-toggle::before {
  content: '';
  position: absolute;
  inset-inline-start: -0.2rem;
  width: 1px;
  height: 0.8rem;
  background: var(--folio-rule, var(--border));
}
.color-toggle .mode-sun,
.dark .color-toggle .mode-moon {
  display: none;
}
.dark .color-toggle .mode-sun {
  display: inline-block;
}
.header-preferences :focus-visible {
  outline: 2px solid var(--folio-highlight, var(--ring));
  outline-offset: -2px;
  border-radius: 0.2rem;
}
@media (pointer: coarse) {
  .language-choice,
  .color-toggle {
    min-width: 2.75rem;
    min-height: 2.75rem;
  }
}
</style>
