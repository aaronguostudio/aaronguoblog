<script setup lang="ts">
const props = defineProps<{
  title: string
  kind: string
  href: string
  image: string
  linkLabel: string
  clip?: string
  initialPoster?: boolean
  priority?: boolean
  playing: boolean
  needsGesture: boolean
}>()
const emit = defineEmits<{ preview: [enabled: boolean] }>()
const { t } = useI18n()
const panel = ref<HTMLElement | null>(null)
const showPoster = ref(Boolean(props.initialPoster))
const leavesSite = computed(() => /^https?:/.test(props.href))
let nearby: IntersectionObserver | undefined
let visible: IntersectionObserver | undefined

function hover(event: PointerEvent) {
  if (
    props.clip &&
    event.pointerType === 'mouse' &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    emit('preview', true)
  }
}

onMounted(() => {
  const card = panel.value
  if (!card) return
  if (!showPoster.value) {
    nearby = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          showPoster.value = true
          nearby?.disconnect()
        }
      },
      { root: card.closest('.reel-viewport'), rootMargin: '0px 96px' },
    )
    nearby.observe(card)
  }
  if (props.clip) {
    visible = new IntersectionObserver(
      ([entry]) => {
        if (entry && entry.intersectionRatio < 0.12) emit('preview', false)
      },
      { threshold: [0, 0.12] },
    )
    visible.observe(card)
  }
})
onBeforeUnmount(() => {
  nearby?.disconnect()
  visible?.disconnect()
})
</script>

<template>
  <article
    ref="panel"
    class="reel-card reel-media"
    :class="{ 'is-playing': playing }"
    @pointerenter="hover"
    @pointerleave="
      (event) => {
        if (event.pointerType === 'mouse') emit('preview', false)
      }
    "
  >
    <img
      v-if="showPoster"
      class="reel-poster"
      :src="image"
      alt=""
      decoding="async"
      :fetchpriority="priority ? 'high' : 'low'"
    />
    <div v-if="clip" class="reel-player-slot" aria-hidden="true"></div>
    <div class="reel-caption">
      <span class="reel-kind">{{ kind }}</span>
      <NuxtLink prefetch-on="interaction" :to="href" class="reel-link" :aria-label="linkLabel">
        <span>{{ title }}</span>
        <MainExternalMark v-if="leavesSite" :size="16" />
      </NuxtLink>
    </div>
    <button
      v-if="clip"
      type="button"
      class="reel-media-button"
      :aria-label="
        t(
          needsGesture
            ? 'portfolio.playWithSound'
            : playing
              ? 'portfolio.pausePreview'
              : 'portfolio.playPreview',
          { title },
        )
      "
      @click="emit('preview', needsGesture || !playing)"
    >
      <span class="reel-media-icon" aria-hidden="true">
        <svg v-if="playing && !needsGesture" width="10" height="10" viewBox="0 0 10 10">
          <path d="M2.5 1.5h1.8v7H2.5zM5.7 1.5h1.8v7H5.7z" fill="currentColor" />
        </svg>
        <svg v-else width="10" height="10" viewBox="0 0 10 10">
          <path d="M2.5 1.5l6 3.5-6 3.5z" fill="currentColor" />
        </svg>
      </span>
    </button>
  </article>
</template>
