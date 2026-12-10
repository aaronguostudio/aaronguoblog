<script setup lang="ts">
const { locale, t } = useI18n()
const switchLocalePath = useSwitchLocalePath()
const colorMode = useColorMode()
const emit = defineEmits<{ select: [] }>()
const languages = [
  { code: 'en', label: 'EN', name: 'Switch to English' },
  { code: 'zh', label: '中文', name: '切换到中文' },
] as const

// The prerendered HTML cannot know the visitor's theme; name the action once it is known.
const mounted = ref(false)
onMounted(() => {
  mounted.value = true
})
const themeLabel = computed(() =>
  !mounted.value
    ? t('navigation.toggleTheme')
    : colorMode.value === 'dark'
      ? t('navigation.lightMode')
      : t('navigation.darkMode'),
)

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
    <span class="language-choices">
      <NuxtLink
        v-for="language in languages"
        :key="language.code"
        prefetch-on="interaction"
        :to="switchLocalePath(language.code)"
        :aria-label="language.code === locale ? undefined : language.name"
        :aria-current="language.code === locale ? 'page' : undefined"
        :hreflang="language.code"
        :lang="language.code"
        class="language-choice"
        @click="emit('select')"
      >
        {{ language.label }}
      </NuxtLink>
    </span>

    <button type="button" class="color-toggle" :aria-label="themeLabel" @click="toggleColorMode">
      <svg
        class="mode-sun"
        aria-hidden="true"
        width="16"
        height="16"
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        stroke-width="1.3"
        stroke-linecap="round"
      >
        <circle cx="8" cy="8" r="3" />
        <path
          d="M8 1.5v1.5M8 13v1.5M1.5 8H3M13 8h1.5M3.4 3.4l1.1 1.1M11.5 11.5l1.1 1.1M3.4 12.6l1.1-1.1M11.5 4.5l1.1-1.1"
        />
      </svg>
      <svg
        class="mode-moon"
        aria-hidden="true"
        width="16"
        height="16"
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        stroke-width="1.3"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <path d="M13.5 9.6A5.6 5.6 0 0 1 6.4 2.5a5.6 5.6 0 1 0 7.1 7.1z" />
      </svg>
    </button>
  </div>
</template>

<style scoped>
.header-preferences {
  display: inline-flex;
  align-items: center;
  gap: 0.75rem;
  color: var(--folio-soft, var(--muted-foreground));
}
.language-choices {
  display: inline-flex;
  gap: 0.75rem;
  font-size: var(--folio-fs-meta);
  letter-spacing: var(--folio-track-meta);
}
.language-choice {
  display: inline-flex;
  align-items: center;
  min-height: 2.75rem;
  color: inherit;
  text-decoration: none;
}
.language-choice[aria-current='page'],
.language-choice:hover,
.color-toggle:hover {
  color: var(--folio-ink, var(--foreground));
}
.color-toggle {
  display: grid;
  place-items: center;
  width: 2.75rem;
  height: 2.75rem;
  margin-inline-end: -0.75rem;
  padding: 0;
  color: inherit;
  background: transparent;
}
.color-toggle .mode-sun,
.dark .color-toggle .mode-moon {
  display: none;
}
.dark .color-toggle .mode-sun {
  display: block;
}
.header-preferences :focus-visible {
  outline: 2px solid var(--folio-highlight, var(--ring));
  outline-offset: -2px;
  border-radius: var(--folio-radius-s, 0.2rem);
}
</style>
