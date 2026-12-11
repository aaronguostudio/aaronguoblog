<script setup lang="ts">
// The links beside an essay: its video as a button with the YouTube mark, then audio.
// The language switch in the site header already leads to the other-language version.
defineProps<{
  youtube?: string
  audio?: string
}>()

const { locale } = useI18n()
const copy = computed(() =>
  locale.value === 'zh'
    ? {
        youtube: '在 YouTube 观看',
        audio: '收听音频',
        opensYoutube: '（在 YouTube 打开）',
        opensAudio: '（在新标签页打开）',
      }
    : {
        youtube: 'Watch on YouTube',
        audio: 'Listen to audio',
        opensYoutube: '(opens YouTube)',
        opensAudio: '(opens in a new tab)',
      },
)
</script>

<template>
  <div v-if="youtube || audio" class="wr-media">
    <a v-if="youtube" :href="youtube" target="_blank" rel="noopener noreferrer" class="wr-watch">
      <svg class="wr-watch-mark" width="22" height="16" viewBox="0 0 22 16" aria-hidden="true">
        <rect width="22" height="16" rx="4.5" fill="#ff0033" />
        <path d="M9 4.75v6.5L14.5 8z" fill="#fff" />
      </svg>
      <span>{{ copy.youtube }}</span>
      <span class="sr-only">{{ copy.opensYoutube }}</span>
    </a>
    <a v-if="audio" :href="audio" target="_blank" rel="noopener noreferrer" class="wr-media-link">
      {{ copy.audio }}
      <svg
        role="img"
        :aria-label="copy.opensAudio"
        width="10"
        height="10"
        viewBox="0 0 12 12"
        fill="none"
        stroke="currentColor"
        stroke-width="1.4"
      >
        <path d="M3.5 8.5l5-5M4.5 3.5h4v4" />
      </svg>
    </a>
  </div>
</template>
