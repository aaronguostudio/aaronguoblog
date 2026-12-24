<script setup lang="ts">
const { t, locale } = useI18n()
const localePath = useLocalePath()
const videoSound = useVideoSound()
const soundBlocked = useVideoSoundBlocked()
const soundOn = computed(() => videoSound.value && !soundBlocked.value)
function toggleSound() {
  const enable = !soundOn.value
  videoSound.value = enable
  soundBlocked.value = false
  if (enable) window.dispatchEvent(new Event(videoSoundGesture))
}
function recording(id: string, title: string, videoId: string, kind: string, portrait = false) {
  return {
    id,
    title,
    kind,
    portrait,
    hasAudio: true,
    href: 'https://www.youtube.com/watch?v=' + videoId,
    linkLabel: t('portfolio.watchRecording', { title }),
    image: '/portfolio/reel/' + id + '.webp',
    clip: '/portfolio/reel/' + id + '-preview.mp4',
  }
}

const pieces = computed(() => [
  recording(
    'out-of-tune',
    locale.value === 'zh' ? '走音' : 'Out of Tune',
    '51J5MFlucnE',
    t('portfolio.films'),
  ),
  recording('jazz-jam', 'Jazz Jam', 'PWBrRix_EzM', t('portfolio.jazzSession'), true),
  {
    id: 'game',
    title: 'Orbit Courier',
    kind: t('portfolio.browserGame'),
    href: 'https://orbit-courier-playtest.vercel.app/',
    linkLabel: t('portfolio.gameLink'),
    image: '/portfolio/reel/orbit.webp',
    clip: '/portfolio/reel/orbit-preview.mp4',
    hasAudio: true,
  },
  {
    id: 'drums',
    title: 'Black Holes',
    kind: t('portfolio.drums'),
    href: 'https://www.youtube.com/watch?v=jkl_v7qkvsA',
    linkLabel: t('portfolio.drumLink'),
    image: '/portfolio/reel/black-holes.webp',
    clip: '/portfolio/reel/black-holes-preview.mp4',
    portrait: true,
    hasAudio: true,
    initialPoster: true,
  },
  { id: 'intro' },
  {
    ...recording('agi-next-year', 'AGI Next Year', 'xiFkuNnbesc', t('portfolio.musicalFilm')),
    initialPoster: true,
  },
  {
    id: 'film',
    title: 'Getaway',
    kind: t('portfolio.films'),
    href: 'https://www.youtube.com/watch?v=uqqumZesB4c',
    linkLabel: t('portfolio.filmLink'),
    image: '/portfolio/reel/getaway.webp',
    clip: '/portfolio/reel/getaway-preview.mp4',
    hasAudio: true,
    // Phones show the edge of this card beside the first one.
    initialPoster: true,
  },
  {
    id: 'vinci',
    title: 'Vinci',
    kind: t('portfolio.macApp'),
    href: localePath('/build/vinci'),
    linkLabel: t('portfolio.vinciLink'),
    image: '/portfolio/vinci.webp',
  },
  recording('faint', 'Faint', 'nLLQ9Sni_dA', t('portfolio.faintCover'), true),
  recording(
    'both-hands',
    locale.value === 'zh' ? '双手' : 'Both Hands',
    'UgeV_QRvKvc',
    t('portfolio.films'),
  ),
])
// Each piece is named once: its title for the counter, title and kind for its thumbnail.
const slides = computed(() =>
  pieces.value.map((slide) => ({
    ...slide,
    label: slide.title
      ? t('portfolio.pieceLabel', { title: slide.title, kind: slide.kind })
      : t('portfolio.introduction'),
    counterLabel: slide.title ?? t('portfolio.introduction'),
  })),
)

const viewport = ref<HTMLElement | null>(null)
const track = ref<HTMLElement | null>(null)
const tabs = ref<HTMLElement | null>(null)
// Phones show the introduction above the row, so the row opens on the newest film instead.
const mobileFirst = 'agi-next-year'
const activeSlide = ref('intro')
const player = useReelPlayer(track, slides)
const initialLayout = computed(() => {
  const intro = slides.value.findIndex((slide) => slide.id === 'intro')
  const before = slides.value.slice(0, intro)
  const widths = before.map((slide) => (slide.portrait ? 'var(--reel-drums)' : 'var(--reel-wide)'))
  return {
    '--reel-before-intro': 'calc(' + [...widths, intro + ' * var(--reel-gap)'].join(' + ') + ')',
    // The intro has its own row on phones, so it does not count as a column.
    '--reel-mobile-first': slides.value
      .filter((slide) => slide.id !== 'intro')
      .findIndex((slide) => slide.id === mobileFirst),
    '--reel-mobile-columns': slides.value.length - 1,
  }
})
const compact = ref(false)
const stops = computed(() => slides.value.filter((slide) => !compact.value || slide.id !== 'intro'))
const activeIndex = computed(() => stops.value.findIndex((slide) => slide.id === activeSlide.value))
const activePiece = computed(() => stops.value[activeIndex.value])
const ready = ref(false)
const pad = (value: number) => String(value).padStart(2, '0')
let observer: ResizeObserver | undefined
let scrollFrame = 0
let lastWidth = 0
let collapsedOn: string | null = null
let drag: { x: number; left: number; id: number; index: number } | null = null
let dragged = false

function beginDrag(event: PointerEvent) {
  dragged = false
  const rail = viewport.value
  if (
    !rail ||
    event.pointerType !== 'mouse' ||
    event.button !== 0 ||
    !(event.target instanceof Element) ||
    !event.target.closest('.reel-media') ||
    event.target.closest('button')
  )
    return
  drag = { x: event.clientX, left: rail.scrollLeft, id: event.pointerId, index: activeIndex.value }
}

function moveDrag(event: PointerEvent) {
  const rail = viewport.value
  if (!drag || !rail || event.pointerId !== drag.id) return
  if (!event.buttons) {
    drag = null
    return
  }
  const distance = drag.x - event.clientX
  if (!dragged && Math.abs(distance) < 7) return
  if (!dragged) {
    dragged = true
    rail.dataset.dragging = ''
    rail.setPointerCapture(drag.id)
    player.stop()
  }
  rail.scrollLeft = drag.left + distance
}

function endDrag(event: PointerEvent) {
  const rail = viewport.value
  if (!drag || !rail || event.pointerId !== drag.id) return
  if (dragged) {
    const delta = rail.scrollLeft - drag.left
    let target = nearestStop(rail.scrollLeft)
    if (target === stops.value[drag.index] && Math.abs(delta) > 48) {
      target = stops.value[drag.index + Math.sign(delta)] ?? target
    }
    delete rail.dataset.dragging
    if (rail.hasPointerCapture(drag.id)) rail.releasePointerCapture(drag.id)
    goTo(target.id)
  }
  drag = null
}

function handleClick(event: MouseEvent) {
  if (dragged && event.detail > 0) {
    event.preventDefault()
    event.stopPropagation()
  }
}

function position(id: string) {
  const rail = viewport.value
  const panel = track.value?.querySelector<HTMLElement>(`[data-panel="${id}"]`)
  if (!rail || !panel) return 0
  if (compact.value)
    return panel.offsetLeft - (track.value?.firstElementChild as HTMLElement).offsetLeft
  return panel.offsetLeft + (panel.offsetWidth - rail.clientWidth) / 2
}

function goTo(id: string, instant = false) {
  const rail = viewport.value
  if (!rail) return
  if (id !== activeSlide.value) player.stop()
  activeSlide.value = id
  const smooth = !instant && !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  rail.scrollTo({ left: position(id), behavior: smooth ? 'smooth' : 'instant' })
}

function step(direction: number) {
  const next = stops.value[activeIndex.value + direction]
  if (next) goTo(next.id)
}

function nearestStop(left: number) {
  return stops.value.reduce((best, slide) =>
    Math.abs(position(slide.id) - left) < Math.abs(position(best.id) - left) ? slide : best,
  )
}

function syncScroll() {
  if (scrollFrame || collapsedOn) return
  scrollFrame = requestAnimationFrame(() => {
    scrollFrame = 0
    const rail = viewport.value
    if (rail && rail.clientWidth >= 160 && !collapsedOn)
      activeSlide.value = nearestStop(rail.scrollLeft).id
  })
}

function syncSize() {
  const rail = viewport.value
  if (!rail) return
  // A collapsed rail (a capture tool, a squeezed window) says nothing about where the reader was.
  if (rail.clientWidth < 160) {
    collapsedOn ??= activeSlide.value
    return
  }
  if (lastWidth === rail.clientWidth && !collapsedOn) return
  const wasCompact = compact.value
  compact.value = window.matchMedia('(max-width: 700px)').matches
  const first = lastWidth === 0 || wasCompact !== compact.value
  lastWidth = rail.clientWidth
  rail.dataset.ready = ''
  ready.value = true
  if (first) {
    collapsedOn = null
    goTo(compact.value ? mobileFirst : 'intro', true)
    return
  }
  // Let the browser re-snap to the new layout first, then return to the same piece.
  const resume = collapsedOn ?? activeSlide.value
  requestAnimationFrame(() => {
    collapsedOn = null
    goTo(resume, true)
  })
}

function preview(slide: (typeof slides.value)[number], enabled: boolean) {
  if (enabled && !(drag && dragged)) player.play(slide)
  else if (!enabled && player.requested.value === slide.id) player.stop()
}

watch(
  [activeSlide, compact],
  () => {
    const nav = tabs.value
    const tab = nav?.querySelector<HTMLElement>(`[data-tab="${activeSlide.value}"]`)
    if (!nav || !tab) return
    const row = nav.getBoundingClientRect()
    const selected = tab.getBoundingClientRect()
    if (selected.left < row.left) nav.scrollLeft += selected.left - row.left
    else if (selected.right > row.right) nav.scrollLeft += selected.right - row.right
  },
  { flush: 'post' },
)

function visibilityChanged() {
  if (document.hidden) player.stop()
}

onMounted(() => {
  syncSize()
  observer = new ResizeObserver(syncSize)
  if (viewport.value) observer.observe(viewport.value)
  document.addEventListener('visibilitychange', visibilityChanged)
})
onBeforeUnmount(() => {
  observer?.disconnect()
  cancelAnimationFrame(scrollFrame)
  document.removeEventListener('visibilitychange', visibilityChanged)
})
</script>

<template>
  <section
    class="folio-hero"
    aria-labelledby="folio-name"
    :style="initialLayout"
    @keydown.esc="player.stop()"
  >
    <div
      ref="viewport"
      class="reel-viewport"
      @scroll.passive="syncScroll"
      @pointerdown="beginDrag"
      @pointermove="moveDrag"
      @pointerup="endDrag"
      @pointercancel="endDrag"
      @dragstart.prevent
      @click.capture="handleClick"
      @keydown.left.prevent="step(-1)"
      @keydown.right.prevent="step(1)"
    >
      <div ref="track" class="reel-track">
        <template v-for="slide in slides" :key="slide.id">
          <div v-if="slide.id === 'intro'" class="reel-card folio-intro" data-panel="intro">
            <div class="folio-intro-copy">
              <i18n-t id="folio-name" keypath="portfolio.intro" tag="h1" scope="global">
                <template #name><em class="folio-signature" lang="en">Aaron Guo</em></template>
                <template #lineBreak><br /></template>
              </i18n-t>
              <i18n-t keypath="portfolio.interests" tag="p" class="folio-interests" scope="global">
                <template #lineBreak><br class="folio-wide-break" /></template>
              </i18n-t>
              <i18n-t keypath="portfolio.current" tag="p" class="folio-current" scope="global">
                <template #vinci
                  ><NuxtLink
                    prefetch-on="interaction"
                    :to="localePath('/build/vinci')"
                    class="folio-inline-project"
                    lang="en"
                    ><img src="/projects/vinci/avatar.webp" width="20" height="20" alt="" />Vinci</NuxtLink
                  ></template
                >
                <template #lineBreak><br class="folio-wide-break" /></template>
              </i18n-t>
              <i18n-t
                keypath="portfolio.writingLine"
                tag="p"
                class="folio-writing-invite"
                scope="global"
              >
                <template #essays>
                  <NuxtLink prefetch-on="interaction" :to="localePath('/blogs')">{{
                    t('portfolio.readMyWriting')
                  }}</NuxtLink>
                </template>
              </i18n-t>
            </div>
          </div>
          <MainReelPanel
            v-else-if="slide.title"
            :data-panel="slide.id"
            :data-portrait="slide.portrait || undefined"
            :title="slide.title"
            :kind="slide.kind"
            :href="slide.href"
            :link-label="slide.linkLabel"
            :image="slide.image"
            :clip="slide.clip"
            :initial-poster="slide.initialPoster"
            :priority="slide.id === mobileFirst"
            :playing="player.playing.value === slide.id"
            :needs-gesture="
              player.blocked.value && player.requested.value === slide.id && !!slide.hasAudio
            "
            @preview="preview(slide, $event)"
          />
        </template>
      </div>
    </div>
    <div class="reel-nav folio-frame">
      <div class="reel-index">
        <div ref="tabs" class="reel-thumbs" role="group" :aria-label="t('portfolio.reelPieces')">
          <button
            v-for="slide in slides"
            :key="slide.id"
            type="button"
            :data-tab="slide.id"
            :aria-label="slide.label"
            :aria-current="activeSlide === slide.id ? 'true' : undefined"
            @click="goTo(slide.id)"
          >
            <span v-if="slide.id === 'intro'" class="reel-thumb">
              <img src="/android-chrome-192x192.png" width="16" height="16" alt="" />
            </span>
            <NuxtImg
              v-else-if="slide.image"
              class="reel-thumb"
              :src="slide.image"
              width="52"
              height="34"
              densities="1x 2x"
              format="webp"
              loading="lazy"
              alt=""
            />
          </button>
        </div>
        <p class="reel-count" :data-ready="ready || undefined">
          <span class="reel-count-current">{{ pad(activeIndex + 1) }}</span> /
          {{ pad(stops.length) }}<span class="reel-count-title">{{
            activePiece?.counterLabel
          }}</span>
        </p>
      </div>
      <div class="reel-controls">
        <button
          type="button"
          class="reel-sound"
          :aria-label="t('navigation.videoSound')"
          :aria-pressed="soundOn"
          :title="t(soundOn ? 'navigation.muteVideos' : 'navigation.enableVideoSound')"
          @click="toggleSound"
        >
          <svg
            aria-hidden="true"
            width="16"
            height="16"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            stroke-width="1.3"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path d="M2.5 6h2.5l3.5-3v10l-3.5-3H2.5z" />
            <path v-if="soundOn" d="M11 5.5a3.5 3.5 0 0 1 0 5M12.8 3.8a6 6 0 0 1 0 8.4" />
            <path v-else d="M11 6.5l3 3M14 6.5l-3 3" />
          </svg>
        </button>
        <button
          type="button"
          :disabled="activeIndex <= 0"
          :aria-label="t('portfolio.previousPanel')"
          @click="step(-1)"
        >
          <svg
            aria-hidden="true"
            width="16"
            height="16"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            stroke-width="1.4"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path d="M13 8H3M7 4L3 8l4 4" />
          </svg>
        </button>
        <button
          type="button"
          :disabled="activeIndex >= stops.length - 1"
          :aria-label="t('portfolio.nextPanel')"
          @click="step(1)"
        >
          <svg
            aria-hidden="true"
            width="16"
            height="16"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            stroke-width="1.4"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path d="M3 8h10M9 4l4 4-4 4" />
          </svg>
        </button>
      </div>
    </div>
  </section>
</template>
