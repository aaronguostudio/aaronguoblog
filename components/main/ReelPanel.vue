<script setup lang="ts">
const props = defineProps<{
  title: string
  kind: string
  href: string
  image: string
  linkLabel: string
  clip?: string
  hasAudio?: boolean
  eager?: boolean
  active: boolean
  sound: boolean
}>()
const emit = defineEmits<{
  preview: [active: boolean]
  sound: [enabled: boolean]
}>()
const { t } = useI18n()
const video = ref<HTMLVideoElement | null>(null)
const panel = ref<HTMLElement | null>(null)
const playing = ref(false)
const failed = ref(false)
let observer: IntersectionObserver | undefined

function hover(event: PointerEvent) {
  if (
    props.clip &&
    !failed.value &&
    event.pointerType === 'mouse' &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    emit('preview', true)
  }
}

function leave(event: PointerEvent) {
  if (event.pointerType === 'mouse') emit('preview', false)
}

function failedPreview() {
  failed.value = true
  playing.value = false
  emit('preview', false)
}

function toggleSound() {
  emit('sound', !(props.active && props.sound))
  emit('preview', true)
}

watch(
  () => [props.active, props.sound],
  async (_state, _previous, onCleanup) => {
    const media = video.value
    if (!media) return
    if (!props.active) {
      media.pause()
      return
    }
    let cancelled = false
    onCleanup(() => {
      cancelled = true
    })
    media.muted = !(props.hasAudio && props.sound)
    try {
      await media.play()
    } catch (error) {
      if (cancelled) return
      if (error instanceof DOMException && error.name === 'NotAllowedError' && !media.muted) {
        emit('sound', false)
      } else {
        emit('preview', false)
      }
    }
  },
)

onMounted(() => {
  if (!props.clip || !panel.value) return
  observer = new IntersectionObserver(
    ([entry]) => {
      if (entry && entry.intersectionRatio < 0.18) emit('preview', false)
    },
    { threshold: [0, 0.18] },
  )
  observer.observe(panel.value)
})

onBeforeUnmount(() => {
  observer?.disconnect()
  video.value?.pause()
})
</script>

<template>
  <article
    ref="panel"
    class="reel-card reel-media"
    :class="{ 'is-playing': playing }"
    @pointerenter="hover"
    @pointerleave="leave"
  >
    <img class="reel-poster" :src="image" alt="" decoding="async" />
    <video
      v-if="clip && !failed"
      ref="video"
      class="reel-video"
      :src="clip"
      :poster="image"
      :preload="eager ? 'auto' : 'none'"
      muted
      playsinline
      loop
      aria-hidden="true"
      @playing="playing = true"
      @pause="playing = false"
      @error="failedPreview"
    />
    <div class="reel-caption">
      <span class="reel-kind">{{ kind }}</span>
      <NuxtLink :to="href" class="reel-link" :aria-label="linkLabel">
        <span>{{ title }}</span>
        <Icon name="heroicons:arrow-up-right" aria-hidden="true" />
      </NuxtLink>
    </div>
    <div v-if="clip && !failed" class="reel-media-controls">
      <button
        type="button"
        class="reel-media-button"
        :aria-label="t(active ? 'portfolio.pausePreview' : 'portfolio.playPreview', { title })"
        @click="emit('preview', !active)"
      >
        <Icon
          :name="active ? 'heroicons:pause-solid' : 'heroicons:play-solid'"
          aria-hidden="true"
        />
      </button>
      <button
        v-if="hasAudio"
        type="button"
        class="reel-media-button"
        :aria-label="t('portfolio.previewSound', { title })"
        :aria-pressed="sound && active"
        @click="toggleSound"
      >
        <Icon
          :name="sound && active ? 'heroicons:speaker-wave' : 'heroicons:speaker-x-mark'"
          aria-hidden="true"
        />
      </button>
    </div>
  </article>
</template>
