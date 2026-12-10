<script setup lang="ts">
import { smartQuotes } from '~/utils/markdown/smart-quotes'

// A video in an essay shows its cover first. YouTube's player, and its requests,
// load only when the reader presses play.
const props = defineProps<{
  videoId: string
  title?: string
  /** A local image to show instead of YouTube's thumbnail. */
  cover?: string
}>()

const { locale } = useI18n()
const playing = ref(false)
const frame = ref<HTMLIFrameElement | null>(null)
const thumbnail = ref(props.cover || `https://i.ytimg.com/vi/${props.videoId}/maxresdefault.jpg`)

const displayTitle = computed(() => smartQuotes(props.title))
const copy = computed(() =>
  locale.value === 'zh'
    ? {
        play: displayTitle.value ? `播放视频：${displayTitle.value}` : '播放视频',
        source: '从 YouTube 播放',
      }
    : {
        play: displayTitle.value ? `Play video: ${displayTitle.value}` : 'Play video',
        source: 'Plays from YouTube',
      },
)
const embedUrl = computed(
  () => `https://www.youtube-nocookie.com/embed/${props.videoId}?autoplay=1&rel=0`,
)

// Older uploads have no full-size thumbnail; YouTube then answers with a 120px placeholder.
function useSmallerThumbnail() {
  const fallback = `https://i.ytimg.com/vi/${props.videoId}/hqdefault.jpg`
  if (thumbnail.value !== fallback) thumbnail.value = fallback
}
function checkThumbnail(event: Event) {
  if ((event.target as HTMLImageElement).naturalWidth <= 120) useSmallerThumbnail()
}

async function play() {
  playing.value = true
  await nextTick()
  frame.value?.focus()
}
</script>

<template>
  <figure class="wr-video not-prose">
    <div class="wr-video-frame">
      <iframe
        v-if="playing"
        ref="frame"
        :src="embedUrl"
        :title="displayTitle || 'YouTube video'"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowfullscreen
        referrerpolicy="strict-origin-when-cross-origin"
      />
      <button v-else type="button" class="wr-video-play" :aria-label="copy.play" @click="play">
        <img
          :src="thumbnail"
          alt=""
          loading="lazy"
          decoding="async"
          @load="checkThumbnail"
          @error="useSmallerThumbnail"
        />
        <span class="wr-video-shade" aria-hidden="true" />
        <span class="wr-video-icon" aria-hidden="true">
          <svg width="18" height="18" viewBox="0 0 10 10">
            <path d="M3 1.8l5.2 3.2L3 8.2z" fill="#fff" />
          </svg>
        </span>
      </button>
    </div>
    <figcaption>
      <span v-if="displayTitle">{{ displayTitle }}</span>
      <span class="wr-video-source">{{ copy.source }}</span>
    </figcaption>
  </figure>
</template>
