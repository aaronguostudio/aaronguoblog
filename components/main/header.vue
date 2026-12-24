<script setup lang="ts">
import { useI18n } from 'vue-i18n'

const { t, locale } = useI18n()
const localePath = useLocalePath()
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

const isMobileMenuOpen = ref(false)
function toggleMobileMenu() {
  isMobileMenuOpen.value = !isMobileMenuOpen.value
}

// Notes live in Writing now; /notes pages still work and mark Writing as the current section.
const navItems = computed(() => [
  { name: t('portfolio.work'), path: '/build' },
  { name: t('navigation.blogs'), path: '/blogs' },
  { name: t('navigation.signal'), path: '/signal' },
  { name: t('navigation.videos'), path: '/videos' },
  { name: t('navigation.learn'), path: '/learn' },
  { name: t('navigation.about'), path: '/about' },
])

const section = computed(() => route.path.replace(/^\/zh(?=\/|$)/, '').split('/')[1])
function currentSection(path: string) {
  return (
    path === '/' + section.value ||
    (path === '/blogs' && ['categories', 'topics', 'playbooks', 'notes'].includes(section.value))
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
    <div data-header-row>
      <NuxtLink
        prefetch-on="interaction"
        :to="localePath('/')"
        data-header-brand
      >
        <img src="/android-chrome-192x192.png" alt="" width="24" height="24" />
        <span class="folio-signature" lang="en">{{ t('navigation.homeTitle') }}</span>
      </NuxtLink>

      <nav data-desktop-nav :aria-label="t('navigation.mainNav')">
        <ul>
          <li v-for="item in navItems" :key="item.path">
            <NuxtLink
              prefetch-on="interaction"
              :to="localePath(item.path)"
              :data-current="currentSection(item.path) || undefined"
            >
              {{ item.name }}
            </NuxtLink>
          </li>
          <li><MainSkillsLink /></li>
        </ul>
        <span class="folio-nav-divider" aria-hidden="true"></span>
        <MainHeaderPreferences data-preferences />
      </nav>

      <NuxtLink
        class="folio-button folio-newsletter"
        prefetch-on="interaction"
        :to="section === 'subscribe' ? '#newsletter-email' : localePath('/subscribe')"
        data-rybbit-event="subscribe_click"
        data-rybbit-prop-location="header"
        @click="isMobileMenuOpen = false"
      >
        <svg
          aria-hidden="true"
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.7"
          stroke-linejoin="round"
        >
          <path d="M3 5h18v14H3z M3 6l9 7 9-7" />
        </svg>
        {{ t('newsletter.name') }}
      </NuxtLink>

      <button
        type="button"
        data-menu-toggle
        :aria-expanded="isMobileMenuOpen"
        aria-controls="mobile-site-navigation"
        :aria-label="t('navigation.menu')"
        @click="toggleMobileMenu"
      >
        <svg
          aria-hidden="true"
          width="20"
          height="20"
          viewBox="0 0 20 20"
          fill="none"
          stroke="currentColor"
          stroke-width="1.5"
          stroke-linecap="round"
        >
          <path v-if="isMobileMenuOpen" d="M5 5l10 10M15 5L5 15" />
          <path v-else d="M3 6.5h14M3 13.5h14" />
        </svg>
      </button>
    </div>

    <div v-show="isMobileMenuOpen" id="mobile-site-navigation">
      <nav :aria-label="t('navigation.mainNav')">
        <ul>
          <li v-for="item in navItems" :key="item.path">
            <NuxtLink
              prefetch-on="interaction"
              :to="localePath(item.path)"
              :data-current="currentSection(item.path) || undefined"
              @click="isMobileMenuOpen = false"
            >
              {{ item.name }}
            </NuxtLink>
          </li>
          <li><MainSkillsLink @click="isMobileMenuOpen = false" /></li>
        </ul>
        <MainHeaderPreferences @select="isMobileMenuOpen = false" />
      </nav>
    </div>
  </header>
</template>
