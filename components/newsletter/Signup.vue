<script setup lang="ts">
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { seoData } from '~/data'

const { t, locale } = useI18n()
const { trackEvent } = useRybbitAnalytics()

interface Props {
  variant?: 'inline' | 'footer' | 'section'
  title?: string
  description?: string
}

const props = withDefaults(defineProps<Props>(), {
  variant: 'inline',
  title: '',
  description: '',
})

// Email subscription state
const email = ref('')
const status = ref<'idle' | 'loading' | 'success' | 'error'>('idle')
const message = ref('')

const subscribe = async () => {
  if (status.value === 'loading') return
  const trimmed = email.value.trim()

  // Client-side validation
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  if (!trimmed || !emailRegex.test(trimmed)) {
    status.value = 'error'
    message.value = t('newsletter.invalidEmail')
    return
  }

  status.value = 'loading'
  message.value = ''
  trackEvent('newsletter_subscribe_attempt', {
    locale: locale.value,
    location: props.variant,
  })

  try {
    const res = await $fetch<{ success: boolean; message: string; status: string }>(
      '/api/subscribe',
      {
        method: 'POST',
        body: { email: trimmed },
      },
    )

    status.value = 'success'
    if (res.status === 'existing') {
      message.value = t('newsletter.alreadySubscribed')
    } else {
      message.value = t('newsletter.success')
    }
    // Track successful newsletter subscription
    trackEvent('newsletter_subscribe', {
      locale: locale.value,
      status: res.status || 'active',
      location: props.variant,
    })
    email.value = ''
  } catch (err: unknown) {
    status.value = 'error'
    const e = err as { data?: { message?: string }; statusMessage?: string }
    message.value = e?.data?.message || e?.statusMessage || t('newsletter.error')
  }
}

// RSS state
const copied = ref(false)
const showRss = ref(false)
const rssPath = computed(() => (locale.value === 'zh' ? '/zh/rss.xml' : '/rss.xml'))
const rssFeedUrl = computed(() => new URL(rssPath.value, seoData.mySite).href)

const copyToClipboard = async () => {
  try {
    await navigator.clipboard.writeText(rssFeedUrl.value)
    copied.value = true
    setTimeout(() => {
      copied.value = false
    }, 2000)
  } catch (err) {
    console.error('Failed to copy:', err)
  }
}
</script>

<template>
  <div id="subscribe" class="folio-signup">
    <div>
      <!-- Newsletter Header -->
      <h3
        :class="['font-bold mb-2 text-foreground', variant === 'inline' ? 'text-2xl' : 'text-xl']"
      >
        {{ title || t('newsletter.title') }}
      </h3>
      <p class="text-muted-foreground mb-6">
        {{ description || t('newsletter.description') }}
      </p>

      <!-- Email Subscription Form -->
      <form
        class="flex flex-col sm:flex-row gap-3 mb-4"
        :aria-busy="status === 'loading'"
        @submit.prevent="subscribe"
      >
        <input
          v-model="email"
          :aria-label="t('newsletter.placeholder')"
          autocomplete="email"
          type="email"
          :placeholder="t('newsletter.placeholder')"
          :disabled="status === 'loading'"
          class="flex-1 px-4 py-3 rounded-lg border border-border bg-background text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent disabled:opacity-50"
        />
        <button
          type="submit"
          :disabled="status === 'loading'"
          class="px-6 py-3 font-semibold text-primary-foreground bg-primary hover:bg-foreground disabled:bg-primary/50 rounded-lg transition-colors flex items-center gap-2 justify-center whitespace-nowrap"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.6"
            class="w-5 h-5"
            :class="{ 'animate-spin motion-reduce:animate-none': status === 'loading' }"
          >
            <path
              :d="status === 'loading' ? 'M12 3a9 9 0 1 1-9 9' : 'M3 5h18v14H3z M3 6l9 7 9-7'"
            />
          </svg>
          <span>{{
            status === 'loading' ? t('newsletter.subscribing') : t('newsletter.subscribe')
          }}</span>
        </button>
      </form>

      <!-- Status Message -->
      <p
        role="status"
        aria-live="polite"
        :class="[
          'text-sm',
          { 'mb-4': message },
          status === 'success'
            ? 'text-green-600 dark:text-green-400'
            : 'text-red-600 dark:text-red-400',
        ]"
      >
        {{ message }}
      </p>

      <!-- RSS Toggle -->
      <div class="mt-6 pt-6 border-t border-border">
        <button
          class="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
          :aria-expanded="showRss"
          @click="showRss = !showRss"
        >
          <Icon name="mdi:rss" class="w-4 h-4" />
          <span>{{ t('rss.title') }}</span>
          <Icon :name="showRss ? 'mdi:chevron-up' : 'mdi:chevron-down'" class="w-4 h-4" />
        </button>

        <!-- RSS Content (collapsible) -->
        <div v-if="showRss" class="mt-4 space-y-4">
          <p class="text-sm text-muted-foreground">
            {{ t('rss.description') }}
          </p>

          <!-- RSS Feed URL -->
          <div class="flex flex-col sm:flex-row gap-2">
            <input
              :aria-label="t('rss.title')"
              :value="rssFeedUrl"
              readonly
              class="flex-1 px-3 py-2 rounded-lg border border-border bg-background text-foreground font-mono text-sm"
            />
            <button
              class="px-4 py-2 text-sm font-medium text-foreground bg-card border border-border rounded-lg hover:bg-secondary transition-colors flex items-center gap-2 justify-center"
              @click="copyToClipboard"
            >
              <Icon :name="copied ? 'mdi:check' : 'mdi:content-copy'" class="w-4 h-4" />
              <span>{{ copied ? t('rss.copied') : t('rss.copy') }}</span>
            </button>
          </div>

          <!-- RSS Reader Links -->
          <div class="space-y-2">
            <p class="text-xs font-semibold text-muted-foreground">
              {{ t('rss.quickSubscribe') }}
            </p>
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <a
                :href="`https://feedly.com/i/subscription/feed/${encodeURIComponent(rssFeedUrl)}`"
                target="_blank"
                rel="noopener noreferrer"
                class="px-3 py-1.5 text-xs font-medium text-muted-foreground bg-card border border-border rounded-lg hover:bg-secondary transition-colors text-center"
              >
                Feedly
              </a>
              <a
                :href="`https://www.inoreader.com/?add_feed=${encodeURIComponent(rssFeedUrl)}`"
                target="_blank"
                rel="noopener noreferrer"
                class="px-3 py-1.5 text-xs font-medium text-muted-foreground bg-card border border-border rounded-lg hover:bg-secondary transition-colors text-center"
              >
                Inoreader
              </a>
              <a
                :href="`https://theoldreader.com/feeds/subscribe?url=${encodeURIComponent(rssFeedUrl)}`"
                target="_blank"
                rel="noopener noreferrer"
                class="px-3 py-1.5 text-xs font-medium text-muted-foreground bg-card border border-border rounded-lg hover:bg-secondary transition-colors text-center"
              >
                The Old Reader
              </a>
              <a
                :href="rssPath"
                target="_blank"
                rel="noopener noreferrer"
                class="px-3 py-1.5 text-xs font-medium text-muted-foreground bg-card border border-border rounded-lg hover:bg-secondary transition-colors text-center"
              >
                {{ t('rss.rawFeed') }}
              </a>
            </div>
          </div>
        </div>
      </div>

      <p class="mt-4 text-xs text-muted-foreground">
        {{ t('rss.privacy') }}
      </p>
    </div>
  </div>
</template>

<style scoped>
.folio-signup {
  min-width: 0;
}
.folio-signup h3 {
  font-size: clamp(1.35rem, 2.2vw, 1.8rem);
  letter-spacing: -0.045em;
  font-weight: 600;
}
.folio-signup form {
  gap: 0.5rem;
}
.folio-signup input {
  min-width: 0;
  border-radius: 0.35rem;
}
.folio-signup button[type='submit'] {
  background: var(--folio-ink);
  color: var(--folio-bg);
  border-radius: 0.35rem;
}
.folio-signup button[type='submit']:hover {
  opacity: 0.85;
}
</style>
