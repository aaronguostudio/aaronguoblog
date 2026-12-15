<script setup lang="ts">
import { seoData } from '~/data'

const { t, locale } = useI18n()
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
  <div>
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
</template>
