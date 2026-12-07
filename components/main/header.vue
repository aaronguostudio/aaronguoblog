<script setup lang="ts">
import { useI18n } from 'vue-i18n'

/**
 * Internationalization setup
 */
const props = defineProps<{ compact?: boolean }>()
const { t, locale } = useI18n()
const localePath = useLocalePath()
const switchLocalePath = useSwitchLocalePath()
const route = useRoute()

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
 * Hydration guard: the SSR/pre-render can produce the wrong locale (defaults to 'en'),
 * causing a class mismatch that Vue's production hydration won't patch.
 * By deferring the active highlight until after mount, server and client both render
 * "no highlight" initially → no mismatch. After mount, the correct button lights up.
 */
const isHydrated = ref(false)

/**
 * Give the sticky header a more legible glass treatment once page content
 * begins moving underneath it, while keeping the top-of-page state airy.
 */
const isScrolled = ref(false)
function updateHeaderScrollState() {
  isScrolled.value = window.scrollY > 12
}

onMounted(() => {
  isHydrated.value = true
  updateHeaderScrollState()
  window.addEventListener('scroll', updateHeaderScrollState, { passive: true })
})

onBeforeUnmount(() => {
  window.removeEventListener('scroll', updateHeaderScrollState)
})

const isChinese = computed(() => locale.value === 'zh')
const showEnActive = computed(() => isHydrated.value && !isChinese.value)
const showZhActive = computed(() => isHydrated.value && isChinese.value)

/**
 * Color mode toggle
 */
const colorMode = useColorMode()
function toggleColorMode() {
  colorMode.preference = colorMode.value === 'dark' ? 'light' : 'dark'
}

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
  { name: props.compact ? t('portfolio.writing') : t('navigation.blogs'), path: '/blogs', exact: false },
  { name: t('navigation.notes'), path: '/notes', exact: false },
  { name: t('navigation.videos'), path: '/videos', exact: false },
  { name: t('navigation.signal'), path: '/signal', exact: false },
  { name: props.compact ? t('portfolio.work') : t('navigation.build'), path: '/build', exact: false },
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
    <div
      data-header-row
      class="flex items-center px-4 container max-w-8xl justify-between mx-auto"
    >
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

        <!-- Language & Theme Toggle Pill -->
        <div data-preferences class="flex items-center rounded-full bg-secondary p-0.5 gap-0.5">
          <NuxtLink
            :to="switchLocalePath('en')"
            class="px-2.5 py-1 text-xs font-medium rounded-full transition-all"
            :class="
              showEnActive
                ? 'bg-background text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            "
            aria-label="Switch to English"
          >
            EN
          </NuxtLink>
          <NuxtLink
            :to="switchLocalePath('zh')"
            class="px-2.5 py-1 text-xs font-medium rounded-full transition-all"
            :class="
              showZhActive
                ? 'bg-background text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            "
            aria-label="Switch to Chinese"
          >
            中
          </NuxtLink>
          <ClientOnly>
            <button
              :aria-label="isChinese ? '切换深浅模式' : 'Toggle dark mode'"
              class="flex items-center justify-center px-2 py-1 rounded-full text-muted-foreground hover:text-foreground transition-colors"
              @click="toggleColorMode"
            >
              <Icon
                :name="colorMode.value === 'dark' ? 'heroicons:sun' : 'heroicons:moon'"
                class="w-3.5 h-3.5"
              />
            </button>
            <template #fallback>
              <div class="w-3.5 h-3.5 px-2 py-1"></div>
            </template>
          </ClientOnly>
        </div>
      </nav>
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
          <!-- Language & Theme Toggle Pill -->
          <div class="flex items-center rounded-full bg-secondary p-0.5 gap-0.5">
            <NuxtLink
              :to="switchLocalePath('en')"
              class="px-3 py-1.5 text-xs font-medium rounded-full transition-all"
              :class="
                showEnActive
                  ? 'bg-background text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              "
              @click="isMobileMenuOpen = false"
            >
              EN
            </NuxtLink>
            <NuxtLink
              :to="switchLocalePath('zh')"
              class="px-3 py-1.5 text-xs font-medium rounded-full transition-all"
              :class="
                showZhActive
                  ? 'bg-background text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              "
              @click="isMobileMenuOpen = false"
            >
              中
            </NuxtLink>
            <ClientOnly>
              <button
                :aria-label="isChinese ? '切换深浅模式' : 'Toggle dark mode'"
                class="flex items-center justify-center px-2 py-1.5 rounded-full text-muted-foreground hover:text-foreground transition-colors"
                @click="toggleColorMode"
              >
                <Icon
                  :name="colorMode.value === 'dark' ? 'heroicons:sun' : 'heroicons:moon'"
                  class="w-3.5 h-3.5"
                />
              </button>
            </ClientOnly>
          </div>
        </div>
      </nav>
    </div>
  </header>
</template>

<style scoped>
.site-header-glass {
  background-color: color-mix(in srgb, var(--background) 42%, transparent);
  border-bottom: 1px solid transparent;
  -webkit-backdrop-filter: blur(6px) saturate(115%);
  backdrop-filter: blur(6px) saturate(115%);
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
