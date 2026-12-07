<script setup lang="ts">
const props = defineProps<{ videoId: string; playback?: { start: number; key: number } }>()
defineEmits<{ play: [] }>()
const { t } = useI18n()

const playerUrl = computed(() => {
  const query = new URLSearchParams({
    autoplay: '1',
    playsinline: '1',
    start: String(props.playback?.start ?? 0),
  })
  return 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(props.videoId) + '?' + query
})
</script>

<template>
  <div class="video-frame">
    <MediaYoutubeFrame
      v-if="playback"
      :key="playback.key"
      :src="playerUrl"
      title="The AI Brief"
      allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; web-share"
      referrerpolicy="strict-origin-when-cross-origin"
      allowfullscreen
    />
    <button v-else type="button" :aria-label="t('signal.playBrief')" @click="$emit('play')">
      <img
        :src="'https://i.ytimg.com/vi/' + videoId + '/maxresdefault.jpg'"
        alt=""
        width="1280"
        height="720"
        loading="lazy"
      />
      <span class="play-button" aria-hidden="true">
        <Icon name="heroicons:play-solid" />
      </span>
    </button>
  </div>
</template>

<style scoped>
.video-frame {
  position: relative;
  aspect-ratio: 16 / 9;
  min-height: 200px;
  background: #0d0c0a;
  border: 1px solid var(--signal-line);
  border-radius: 0.6rem;
  overflow: hidden;
}

.video-frame iframe,
.video-frame button,
.video-frame img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}

.video-frame img {
  object-fit: cover;
}

.video-frame button:focus-visible {
  outline: 2px solid var(--signal-editorial-accent);
  outline-offset: -4px;
}

.play-button {
  position: relative;
  display: inline-grid;
  width: 3.6rem;
  height: 3.6rem;
  place-items: center;
  background: rgb(0 0 0 / 80%);
  border: 1px solid rgb(255 255 255 / 85%);
  border-radius: 50%;
  color: white;
  font-size: 1.55rem;
}

.video-frame button:hover .play-button {
  background: #171613;
}
</style>
