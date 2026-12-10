<script setup lang="ts">
// The links beside an essay: its other-language version, then video and audio.
// Only links that leave the site carry the ↗ mark.
defineProps<{
  youtube?: string
  audio?: string
  translation?: { to: string; label: string; lang: string } | null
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
  <div v-if="youtube || audio || translation" class="wr-media">
    <NuxtLink v-if="translation" :to="translation.to" :lang="translation.lang" class="wr-media-link">
      {{ translation.label }}
    </NuxtLink>
    <a
      v-if="youtube"
      :href="youtube"
      target="_blank"
      rel="noopener noreferrer"
      class="wr-media-link"
    >
      {{ copy.youtube }}
      <svg
        role="img"
        :aria-label="copy.opensYoutube"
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
