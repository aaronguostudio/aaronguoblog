<script setup lang="ts">
const props = defineProps<{
  title: string
  kind: string
  href: string
  image: string
  linkLabel: string
  clip?: string
  initialPoster?: boolean
  playing: boolean
  needsGesture: boolean
}>()
const emit = defineEmits<{ preview: [enabled: boolean] }>()
const { t } = useI18n()
const panel = ref<HTMLElement | null>(null)
const showPoster = ref(Boolean(props.initialPoster))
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
    <img v-if="showPoster" class="reel-poster" :src="image" alt="" decoding="async" />
    <div v-if="clip" class="reel-player-slot" aria-hidden="true"></div>
    <div class="reel-caption">
      <span class="reel-kind">{{ kind }}</span>
      <NuxtLink prefetch-on="interaction" :to="href" class="reel-link" :aria-label="linkLabel">
        <span>{{ title }}</span>
        <Icon name="heroicons:arrow-up-right" aria-hidden="true" />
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
      <Icon
        :name="playing && !needsGesture ? 'heroicons:pause-solid' : 'heroicons:play-solid'"
        aria-hidden="true"
      />
    </button>
  </article>
</template>
