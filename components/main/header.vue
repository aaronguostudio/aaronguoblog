<script setup lang="ts">
import { useI18n } from 'vue-i18n'

/**
 * Internationalization setup
 */
const { t, locale } = useI18n()
const localePath = useLocalePath()
const route = useRoute()
const videoSound = useVideoSound()
const soundBlocked = useVideoSoundBlocked()
const soundOn = computed(() => videoSound.value && !soundBlocked.value)
function toggleSound() {
  const enable = !soundOn.value
  videoSound.value = enable
  soundBlocked.value = false
  if (enable) window.dispatchEvent(new Event(videoSoundGesture))
}

/**
 * Sync the i18n_redirected cookie with the current locale.
 * The @nuxtjs/i18n module reads this cookie on page load to determine the redirect target.
 * Without this sync, the cookie can get stuck on a stale value (e.g. 'zh')
 * even after the user switches to English.
 */
const i18nCookie = useCookie('i18n_redirected')
watch(
  locale,
  (newLocale) => {
    if (i18nCookie.value !== newLocale) {
      i18nCookie.value = newLocale
    }
  },
  { immediate: true },
)

const isChinese = computed(() => locale.value === 'zh')

/**
 * Mobile menu state
 */
const isMobileMenuOpen = ref(false)
function toggleMobileMenu() {
  isMobileMenuOpen.value = !isMobileMenuOpen.value
}

const navItems = computed(() => [
  { name: t('portfolio.work'), path: '/build' },
  { name: t('portfolio.writing'), path: '/blogs' },
  { name: t('navigation.notes'), path: '/notes' },
  { name: t('navigation.signal'), path: '/signal' },
  { name: t('navigation.videos'), path: '/videos' },
  { name: t('navigation.learn'), path: '/learn' },
  { name: t('navigation.about'), path: '/about' },
])

const section = computed(() => route.path.replace(/^\/zh(?=\/|$)/, '').split('/')[1])
function currentSection(path: string) {
  return (
    path === '/' + section.value ||
    (path === '/blogs' && ['categories', 'playbooks'].includes(section.value))
  )
}
watch(
  () => route.fullPath,
  () => {
    isMobileMenuOpen.value = false
  },
)
</script>

<template>
  <header class="sticky top-0 z-50">
    <div data-header-row class="flex items-center px-4 container max-w-8xl justify-between mx-auto">
      <!-- Logo/Site Title -->
      <NuxtLink
        prefetch-on="interaction"
        :to="localePath('/')"
        data-header-brand
        class="flex items-center gap-2.5 hover:opacity-80 transition-opacity"
      >
        <img
          src="/android-chrome-192x192.png"
          alt=""
          class="w-11 h-11 sm:w-14 sm:h-14 rounded-xl"
        />
        <div class="flex flex-col items-start">
          <span class="text-base sm:text-2xl font-bold leading-tight">
            {{ t('navigation.homeTitle') }}
          </span>
        </div>
      </NuxtLink>

      <!-- Desktop Navigation -->
      <nav data-desktop-nav class="hidden xl:flex items-center space-x-4 2xl:space-x-6">
        <!-- Navigation Links -->
        <ul class="flex items-center space-x-4 text-sm 2xl:space-x-6 2xl:text-base">
          <li v-for="item in navItems" :key="item.path">
            <NuxtLink
              prefetch-on="interaction"
              :to="localePath(item.path)"
              :data-current="currentSection(item.path) || undefined"
              :class="[
                'py-2 transition-colors hover:text-primary',
                currentSection(item.path)
                  ? 'text-primary font-medium'
                  : 'text-muted-foreground hover:text-foreground',
              ]"
            >
              {{ item.name }}
            </NuxtLink>
          </li>
          <li><MainSkillsLink /></li>
        </ul>

        <MainHeaderPreferences data-preferences />
      </nav>

      <button
        type="button"
        class="site-sound-toggle"
        :aria-label="t('navigation.videoSound')"
        :aria-pressed="soundOn"
        :title="t(soundOn ? 'navigation.muteVideos' : 'navigation.enableVideoSound')"
        @click="toggleSound"
      >
        <Icon
          :name="soundOn ? 'heroicons:speaker-wave' : 'heroicons:speaker-x-mark'"
          aria-hidden="true"
        />
      </button>

      <!-- Mobile menu button -->
      <button
        class="xl:hidden p-2 rounded-md hover:bg-secondary"
        data-menu-toggle
        :aria-expanded="isMobileMenuOpen"
        aria-controls="mobile-site-navigation"
        :aria-label="isChinese ? '菜单' : 'Menu'"
        @click="toggleMobileMenu"
      >
        <Icon :name="isMobileMenuOpen ? 'heroicons:x-mark' : 'heroicons:bars-3'" class="w-6 h-6" />
      </button>
    </div>

    <!-- Mobile Navigation Menu -->
    <div v-show="isMobileMenuOpen" id="mobile-site-navigation" class="xl:hidden">
      <nav class="container max-w-8xl mx-auto px-4 py-4 flex flex-col space-y-4">
        <ul class="flex flex-col space-y-3">
          <li v-for="item in navItems" :key="item.path">
            <NuxtLink
              prefetch-on="interaction"
              :to="localePath(item.path)"
              :data-current="currentSection(item.path) || undefined"
              :class="[
                'block py-2 transition-colors hover:text-primary',
                currentSection(item.path)
                  ? 'text-primary font-medium'
                  : 'text-muted-foreground hover:text-foreground',
              ]"
              @click="isMobileMenuOpen = false"
            >
              {{ item.name }}
            </NuxtLink>
          </li>
          <li><MainSkillsLink class="min-h-11" @click="isMobileMenuOpen = false" /></li>
        </ul>

        <div class="flex items-center justify-between pt-4 border-t border-border">
          <MainHeaderPreferences @select="isMobileMenuOpen = false" />
        </div>
      </nav>
    </div>
  </header>
</template>

<style scoped>
[data-header-brand] {
  margin-inline-end: auto;
}
.site-sound-toggle {
  display: grid;
  flex: none;
  place-items: center;
  width: 2rem;
  height: 2.25rem;
  color: var(--folio-soft, var(--muted-foreground));
  font-size: 1rem;
  background: transparent;
}
.site-sound-toggle:is(:hover, :focus-visible, [aria-pressed='true']) {
  color: var(--folio-ink, var(--foreground));
}
.site-sound-toggle:focus-visible {
  outline: 2px solid var(--folio-highlight, var(--ring));
  outline-offset: -2px;
  border-radius: 0.2rem;
}
@media (pointer: coarse) {
  .site-sound-toggle {
    width: 2.75rem;
    height: 2.75rem;
  }
}
</style>
