<script setup lang="ts">
import { useI18n } from 'vue-i18n'

/**
 * Internationalization setup
 */
const props = defineProps<{ compact?: boolean }>()
const { t, locale } = useI18n()
const localePath = useLocalePath()
const route = useRoute()
const videoSound = useVideoSound()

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

/**
 * Give the sticky header a more legible glass treatment once page content
 * begins moving underneath it, while keeping the top-of-page state airy.
 */
const isScrolled = ref(false)
function updateHeaderScrollState() {
  isScrolled.value = window.scrollY > 12
}

onMounted(() => {
  updateHeaderScrollState()
  window.addEventListener('scroll', updateHeaderScrollState, { passive: true })
})

onBeforeUnmount(() => {
  window.removeEventListener('scroll', updateHeaderScrollState)
})

const isChinese = computed(() => locale.value === 'zh')

/**
 * Mobile menu state
 */
const isMobileMenuOpen = ref(false)
function toggleMobileMenu() {
  isMobileMenuOpen.value = !isMobileMenuOpen.value
}

/**
 * Navigation items - computed to be reactive to language changes
 */
const navItems = computed(() => [
  {
    name: props.compact ? t('portfolio.writing') : t('navigation.blogs'),
    path: '/blogs',
    exact: false,
  },
  { name: t('navigation.notes'), path: '/notes', exact: false },
  { name: t('navigation.videos'), path: '/videos', exact: false },
  { name: t('navigation.signal'), path: '/signal', exact: false },
  {
    name: props.compact ? t('portfolio.work') : t('navigation.build'),
    path: '/build',
    exact: false,
  },
  { name: t('navigation.learn'), path: '/learn', exact: false },
  { name: t('navigation.about'), path: '/about', exact: false },
])

const visibleNavItems = computed(() => {
  if (!props.compact) return navItems.value
  return ['/build', '/blogs', '/notes', '/signal', '/videos', '/learn', '/about'].flatMap((path) =>
    navItems.value.filter((item) => item.path === path),
  )
})

/**
 * Active route detection
 */
function isActive(path: string, exact = false) {
  // Handle both localized and non-localized paths
  const currentPath = route.path

  if (exact) {
    return currentPath === path || currentPath === `/${locale.value}`
  }

  return (
    currentPath === path ||
    currentPath.startsWith(`/${locale.value}${path}`) ||
    currentPath.startsWith(path)
  )
}
</script>

<template>
  <header
    class="site-header-glass sticky top-0 z-50 py-4 text-foreground"
    :class="{ 'site-header-glass--scrolled': isScrolled }"
  >
    <div data-header-row class="flex items-center px-4 container max-w-8xl justify-between mx-auto">
      <!-- Logo/Site Title -->
      <NuxtLink
        :to="localePath('/')"
        data-header-brand
        class="flex items-center gap-2.5 hover:opacity-80 transition-opacity"
      >
        <img
          src="/android-chrome-192x192.png"
          :alt="compact ? '' : 'AG Logo'"
          class="w-11 h-11 sm:w-14 sm:h-14 rounded-xl"
        />
        <div class="flex flex-col items-start">
          <span class="text-base sm:text-2xl font-bold leading-tight">
            {{ t('navigation.homeTitle') }}
          </span>
          <span v-if="!compact" class="hidden sm:block text-sm text-muted-foreground leading-tight">
            AI-native builder. Human-first thinker.
          </span>
        </div>
      </NuxtLink>

      <!-- Desktop Navigation -->
      <nav data-desktop-nav class="hidden xl:flex items-center space-x-4 2xl:space-x-6">
        <!-- Navigation Links -->
        <ul class="flex items-center space-x-4 text-sm 2xl:space-x-6 2xl:text-base">
          <li v-for="item in visibleNavItems" :key="item.path">
            <NuxtLink
              :to="localePath(item.path)"
              :class="[
                'py-2 transition-colors hover:text-primary',
                isActive(item.path, item.exact)
                  ? 'text-primary font-medium'
                  : 'text-muted-foreground hover:text-foreground',
              ]"
            >
              {{ item.name }}
            </NuxtLink>
          </li>
          <li v-if="!compact"><MainSkillsLink /></li>
        </ul>

        <MainHeaderPreferences data-preferences />
      </nav>

      <button
        type="button"
        class="site-sound-toggle"
        :aria-label="t('navigation.videoSound')"
        :aria-pressed="videoSound"
        :title="t(videoSound ? 'navigation.muteVideos' : 'navigation.enableVideoSound')"
        @click="videoSound = !videoSound"
      >
        <Icon
          :name="videoSound ? 'heroicons:speaker-wave' : 'heroicons:speaker-x-mark'"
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
          <li v-for="item in visibleNavItems" :key="item.path">
            <NuxtLink
              :to="localePath(item.path)"
              :class="[
                'block py-2 transition-colors hover:text-primary',
                isActive(item.path, item.exact)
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

.site-header-glass {
  background-color: color-mix(in srgb, var(--background) 42%, transparent);
  border-bottom: 1px solid transparent;
  -webkit-backdrop-filter: blur(6px) saturate(115%);
  backdrop-filter: blur(6px) saturate(115%);
}

.site-header-glass:where(:not(.folio-header)) {
  transition:
    background-color 180ms ease,
    border-color 180ms ease,
    box-shadow 180ms ease,
    backdrop-filter 180ms ease;
}

.site-header-glass--scrolled {
  background-color: color-mix(in srgb, var(--background) 84%, transparent);
  border-bottom-color: color-mix(in srgb, var(--border) 72%, transparent);
  box-shadow: 0 12px 32px color-mix(in srgb, var(--foreground) 6%, transparent);
  -webkit-backdrop-filter: blur(18px) saturate(140%);
  backdrop-filter: blur(18px) saturate(140%);
}

@media (prefers-reduced-motion: reduce) {
  .site-header-glass {
    transition: none;
  }
}
</style>
