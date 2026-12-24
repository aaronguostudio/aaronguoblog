<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { youtubeChannels } from '~/data/channels'
import youtubeData from '~/data/youtube.json'
import zhTitles from '~/data/video-titles-zh.json'
import { serializeJsonLd } from '~/utils/article-schema'
import { featuredVideo } from '~/utils/featured-video'
import { localVideoTitle } from '~/utils/home-feed'
import { VIDEOS_JSONLD_KEY, buildVideoCollectionSchema } from '~/utils/video-schema'

const { t, locale } = useI18n()
const route = useRoute()

type VideoFormat = 'videos' | 'shorts'

type ChannelVideo = {
  id: string
  title: string
  thumbnail: string
  publishedAt: string
  durationSeconds: number
  viewCount: number
}

type ChannelLibrary = {
  channel: {
    subscriberCount: number
    viewCount: number
    videoCount: number
  }
  videos: ChannelVideo[]
  shorts: ChannelVideo[]
}

const libraries: Record<string, ChannelLibrary> = youtubeData.channels
const channels = youtubeChannels.map((channel) => ({
  ...channel,
  library: libraries[channel.id === 'drum' ? 'drumnext' : channel.id],
}))

// YouTube titles are English; the Chinese page uses data/video-titles-zh.json when it has one.
const titleOf = (id: string, title: string) =>
  (locale.value.startsWith('zh') && (zhTitles as Record<string, string>)[id]) || title

// The banner splits "AGI Next Year | AI's 2026, the Musical" into a headline and the line above it.
const featured = featuredVideo(youtubeData.channels)
const premiere = computed(() => {
  if (!featured) return undefined
  const { title, series } = localVideoTitle(
    featured.title,
    locale.value,
    (zhTitles as Record<string, string>)[featured.id],
  )
  const channel = channels.find(({ library }) => library === libraries[featured.channel])
  return { ...featured, headline: title, kicker: series ?? (channel ? t(channel.nameKey) : '') }
})

useSectionSeo(
  () => t('videos.title'),
  () => t('videos.seoDescription'),
  '/portfolio/reel/getaway-social.jpg',
)

// YouTube's smaller stills. The 640px one is letterboxed to 4:3, which the 16:9 crop hides;
// Shorts use a tall crop, so they keep the full-size still.
const stillSrcset = (id: string) =>
  `https://i.ytimg.com/vi_webp/${id}/mqdefault.webp 320w, https://i.ytimg.com/vi_webp/${id}/sddefault.webp 640w`

const chunkSize = 6
const activeChannelId = ref(channels[0].id)
const activeFormat = ref<VideoFormat>('videos')
const visibleCount = ref(chunkSize)
const releaseList = ref<HTMLUListElement | null>(null)
const channelHeading = ref<HTMLHeadingElement | null>(null)

const activeChannel = computed(
  () => channels.find((channel) => channel.id === activeChannelId.value) ?? channels[0],
)
const formats = computed(() => {
  const library = activeChannel.value.library
  const options: { id: VideoFormat; label: string }[] = [
    { id: 'videos', label: t('videos.fullLength') },
    { id: 'shorts', label: t('drum.shorts') },
  ]
  return options.filter(({ id }) => library?.[id].length)
})

const currentFormat = computed(
  () =>
    formats.value.find(({ id }) => id === activeFormat.value)?.id ??
    formats.value[0]?.id ??
    'videos',
)
const channelVideos = computed(() => activeChannel.value.library?.[currentFormat.value] ?? [])
const channelStats = computed(() => {
  const stats = activeChannel.value.library?.channel
  return stats
    ? [
        { label: t('drum.subscribers'), value: stats.subscriberCount },
        { label: t('drum.totalViews'), value: stats.viewCount },
        { label: t('drum.totalVideos'), value: stats.videoCount },
      ]
    : []
})
const visibleVideos = computed(() => channelVideos.value.slice(0, visibleCount.value))

function selectFormat(format: VideoFormat) {
  activeFormat.value = format
  visibleCount.value = chunkSize
}

function selectChannel(channelId: string) {
  if (activeChannelId.value === channelId) return

  activeChannelId.value = channelId
  selectFormat('videos')
}

// Prerendered pages share the default channel. Read the URL once the page has hydrated.
onMounted(() => {
  watch(
    () => route.query.channel,
    async (requestedId) => {
      const channel = channels.find(({ id }) => id === requestedId)
      selectChannel(channel?.id ?? channels[0].id)

      // The section may not exist when the router first tries to scroll to the hash.
      if (route.hash === '#video-channel-heading') {
        await nextTick()
        channelHeading.value?.scrollIntoView({ block: 'start' })
      }
    },
    { immediate: true },
  )
})

async function showMore() {
  const firstNewIndex = visibleVideos.value.length
  visibleCount.value += chunkSize
  await nextTick()
  releaseList.value?.children[firstNewIndex]?.querySelector('a')?.focus()
}

const formatDate = (value: string) =>
  new Intl.DateTimeFormat(locale.value, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'America/Edmonton',
  }).format(new Date(value))

const formatNumber = (value: number) => new Intl.NumberFormat(locale.value).format(value)

function formatDuration(seconds: number) {
  const minutes = Math.floor(seconds / 60)
  const remainder = String(seconds % 60).padStart(2, '0')
  if (minutes < 60) return `${minutes}:${remainder}`

  return `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}:${remainder}`
}

const getVideoUrl = (id: string) => `https://www.youtube.com/watch?v=${id}`

// Every channel's newest videos as structured data; the HTML lists only the default channel.
useHead(() => {
  const schema = buildVideoCollectionSchema({
    path: route.path,
    locale: locale.value,
    name: t('videos.title'),
    description: t('videos.seoDescription'),
    channels: channels.map((channel) => channel.library ?? {}),
  })
  return {
    script: schema
      ? [
          {
            key: VIDEOS_JSONLD_KEY,
            type: 'application/ld+json',
            textContent: serializeJsonLd(schema),
          },
        ]
      : [],
  }
})
</script>

<template>
  <main class="folio-page videos-page">
    <header class="folio-page-head">
      <h1 class="folio-title">{{ t('videos.title') }}</h1>
      <p class="folio-deck">{{ t('videos.description') }}</p>
    </header>
    <section v-if="premiere" aria-labelledby="video-premiere-title">
      <a
        :href="getVideoUrl(premiere.id)"
        target="_blank"
        rel="noopener noreferrer"
        aria-labelledby="video-premiere-title video-premiere-watch"
        class="video-premiere group grid items-center gap-5 border-b border-[var(--line-subtle)] py-5 sm:gap-8 md:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] md:py-7 lg:gap-12"
      >
        <div class="min-w-0">
          <p class="video-kicker text-xs font-semibold uppercase tracking-[0.12em]">
            {{ premiere.kicker }}
          </p>
          <h2 id="video-premiere-title" class="video-premiere-title mt-2 sm:mt-3">
            {{ premiere.headline }}
          </h2>
          <p
            class="mt-3 flex flex-wrap items-baseline gap-x-2 text-sm text-muted-foreground sm:mt-4 sm:text-base"
          >
            <time :datetime="premiere.publishedAt">{{ formatDate(premiere.publishedAt) }}</time>
            <template v-if="premiere.durationSeconds > 0">
              <span aria-hidden="true">·</span>
              <span class="tabular-nums">{{ formatDuration(premiere.durationSeconds) }}</span>
            </template>
          </p>
          <span
            id="video-premiere-watch"
            class="video-watch mt-4 inline-flex min-h-11 items-center gap-2 rounded-md px-4 py-2 text-sm font-semibold transition-colors sm:mt-6"
          >
            <Icon name="heroicons:play-solid" class="h-4 w-4" />
            {{ t('drum.watchOnYouTube') }}
          </span>
        </div>
        <NuxtImg
          :src="premiere.thumbnail"
          alt=""
          width="1280"
          height="720"
          sizes="427:90vw 768:590px"
          fetchpriority="high"
          preload
          class="order-first aspect-video w-full rounded-lg bg-muted object-cover"
        />
      </a>
    </section>

    <section aria-labelledby="video-channel-heading" class="pt-5 sm:pt-6">
      <h2
        id="video-channel-heading"
        ref="channelHeading"
        class="scroll-mt-24 text-xl font-semibold tracking-tight text-foreground sm:text-2xl"
      >
        {{ t('videos.channelLineup') }}
      </h2>
      <div
        class="mt-2 grid grid-cols-3 divide-x divide-[var(--line-subtle)] border-b border-[var(--line-subtle)]"
      >
        <button
          v-for="channel in channels"
          :key="channel.id"
          type="button"
          :aria-pressed="activeChannelId === channel.id"
          :aria-label="t('videos.selectChannel', { channel: t(channel.nameKey) })"
          aria-controls="video-channel-library"
          class="video-channel-option relative flex min-w-0 flex-col items-center justify-start gap-2 px-2 py-3 text-center text-xs font-semibold text-foreground transition-colors sm:flex-row sm:justify-start sm:gap-3 sm:px-4 sm:py-3 sm:text-left sm:text-sm lg:text-base"
          @click="selectChannel(channel.id)"
        >
          <NuxtImg
            v-if="channel.logo"
            :src="channel.logo"
            densities="1x 2x"
            width="44"
            height="44"
            alt=""
            class="h-9 w-9 shrink-0 rounded-full bg-muted object-cover sm:h-11 sm:w-11"
          />
          <span
            v-else
            class="grid h-9 w-9 place-items-center rounded-full bg-muted sm:h-11 sm:w-11"
          >
            <Icon :name="channel.icon" class="h-5 w-5" />
          </span>
          <span>{{ t(channel.nameKey) }}</span>
          <span class="ml-auto hidden shrink-0 text-muted-foreground md:block">
            <Icon name="heroicons:chevron-right" class="h-4 w-4" />
          </span>
        </button>
      </div>

      <section
        id="video-channel-library"
        aria-labelledby="video-channel-title"
        class="mt-4 sm:mt-6"
      >
        <div
          class="flex flex-wrap items-center gap-x-5 gap-y-1 border-b border-[var(--line-subtle)] sm:gap-x-7"
        >
          <h3
            id="video-channel-title"
            aria-live="polite"
            class="py-2 text-xl font-semibold tracking-tight text-foreground sm:text-2xl"
          >
            {{ t(activeChannel.nameKey) }}
          </h3>
          <div
            v-if="formats.length"
            class="order-last flex basis-full gap-4 sm:order-none sm:basis-auto"
          >
            <button
              v-for="format in formats"
              :key="format.id"
              type="button"
              :aria-pressed="currentFormat === format.id"
              aria-controls="video-releases"
              class="video-format inline-flex min-h-11 items-center border-b-2 border-transparent text-sm font-medium text-muted-foreground transition-colors"
              @click="selectFormat(format.id)"
            >
              {{ format.label }}
            </button>
          </div>
          <a
            :href="activeChannel.url"
            target="_blank"
            rel="noopener noreferrer"
            class="ml-auto inline-flex min-h-11 items-center gap-1.5 text-xs font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline sm:text-sm"
          >
            {{ t('videos.openChannel') }}
            <Icon name="heroicons:arrow-up-right" class="h-3.5 w-3.5" />
          </a>
        </div>

        <p class="mt-3 text-sm leading-relaxed text-muted-foreground">
          {{ t(activeChannel.descriptionKey) }}
        </p>

        <div id="video-releases" class="mt-2 sm:mt-3">
          <ul
            v-if="visibleVideos.length"
            id="video-releases"
            ref="releaseList"
            class="video-grid"
            :class="{ 'video-grid--shorts': currentFormat === 'shorts' }"
          >
            <li v-for="video in visibleVideos" :key="video.id">
              <a
                :href="getVideoUrl(video.id)"
                target="_blank"
                rel="noopener noreferrer"
                class="video-release group block"
              >
                <div class="video-still relative overflow-hidden rounded-md bg-muted">
                  <img
                    :src="video.thumbnail"
                    :srcset="currentFormat === 'videos' ? stillSrcset(video.id) : undefined"
                    sizes="(max-width: 430px) 90vw, (max-width: 760px) 45vw, 350px"
                    alt=""
                    loading="lazy"
                    decoding="async"
                    :width="currentFormat === 'shorts' ? 72 : 160"
                    :height="currentFormat === 'shorts' ? 128 : 90"
                    class="h-full w-full object-cover"
                  />
                  <span
                    v-if="video.durationSeconds > 0"
                    class="absolute bottom-1 right-1 rounded bg-black/85 px-1 py-0.5 text-[10px] tabular-nums text-white"
                    >{{ formatDuration(video.durationSeconds) }}</span
                  >
                </div>
                <div class="min-w-0">
                  <p
                    class="text-sm font-semibold leading-snug text-foreground underline-offset-4 group-hover:underline sm:text-base"
                  >
                    {{ titleOf(video.id, video.title) }}
                  </p>
                  <p
                    class="mt-1 flex flex-wrap items-baseline gap-x-1.5 text-xs text-muted-foreground"
                  >
                    <time :datetime="video.publishedAt">{{ formatDate(video.publishedAt) }}</time>
                    <span aria-hidden="true">·</span>
                    <span>{{ formatNumber(video.viewCount) }} {{ t('drum.views') }}</span>
                  </p>
                </div>
              </a>
            </li>
          </ul>
          <p v-else class="py-8 text-sm text-muted-foreground">
            {{ t('drum.noVideos') }}
          </p>
          <button
            v-if="channelVideos.length > visibleVideos.length"
            type="button"
            class="video-more mt-4 inline-flex min-h-11 items-center gap-2 rounded-md border border-[var(--line-subtle)] px-4 py-2 text-sm font-medium transition-colors"
            @click="showMore"
          >
            {{ t('videos.loadMore') }}
            <Icon name="heroicons:chevron-down" class="h-4 w-4" />
          </button>
        </div>

        <dl
          v-if="channelStats.length"
          class="mt-6 flex flex-wrap gap-x-5 gap-y-1 border-t border-[var(--line-subtle)] pt-3 text-xs text-muted-foreground"
        >
          <div v-for="stat in channelStats" :key="stat.label" class="flex items-baseline gap-1.5">
            <dt>{{ stat.label }}</dt>
            <dd class="font-semibold tabular-nums text-foreground">
              {{ formatNumber(stat.value) }}
            </dd>
          </div>
        </dl>
      </section>
    </section>
    <p class="mt-6 text-xs text-muted-foreground">
      <a
        :href="
          locale.startsWith('zh') ? '/aaron-studio-youtube-zh.html' : '/aaron-studio-youtube.html'
        "
        class="underline underline-offset-4"
        >{{ t('videos.toolsPrivacy') }}</a
      >
    </p>
  </main>
</template>

<style scoped>
.videos-page {
  --video-accent: var(--folio-ink);
  --video-warm-ink: var(--folio-ink);
  --video-tint: var(--folio-wash);
  --video-watch-bg: var(--folio-ink);
  --video-watch-ink: var(--folio-bg);
}
.video-kicker {
  color: var(--video-accent);
}

.video-premiere-title {
  color: var(--video-warm-ink);
  font-family: Georgia, 'Songti SC', 'Noto Serif SC', serif;
  font-size: clamp(1.95rem, 4.4vw, 3.65rem);
  font-weight: 600;
  letter-spacing: -0.032em;
  line-height: 1.04;
  text-wrap: balance;
}

.video-watch {
  background-color: var(--video-watch-bg);
  color: var(--video-watch-ink);
}

.video-premiere:hover .video-watch,
.video-premiere:focus-visible .video-watch {
  background-color: color-mix(in srgb, var(--video-watch-bg) 90%, var(--video-accent));
}

.video-channel-option[aria-pressed='true'] {
  box-shadow: inset 0 -2px var(--video-accent);
}

.video-channel-option:hover,
.video-channel-option[aria-pressed='true'],
.video-release:hover,
.video-more:hover {
  background-color: var(--video-tint);
}

.video-format:hover,
.video-format[aria-pressed='true'] {
  color: var(--foreground);
}

.video-format[aria-pressed='true'] {
  border-color: var(--video-accent);
}
.video-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 2rem 1.3rem;
  margin-block: 1.4rem;
}
.video-grid--shorts {
  grid-template-columns: repeat(4, minmax(0, 1fr));
}
.video-still {
  aspect-ratio: 16/9;
  margin-bottom: 0.7rem;
}
.video-grid--shorts .video-still {
  aspect-ratio: 9/14;
}
.video-release:hover {
  background: transparent;
}
.video-kicker {
  text-transform: none;
  letter-spacing: 0.01em;
}
.video-premiere-title {
  font-family: inherit;
  font-weight: 590;
  line-height: 1.1;
  letter-spacing: -0.055em;
  font-size: clamp(1.65rem, 3vw, 2.85rem);
}
@media (max-width: 760px) {
  .video-grid,
  .video-grid--shorts {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 1.4rem 0.85rem;
  }
}
@media (max-width: 430px) {
  .video-grid:not(.video-grid--shorts) {
    grid-template-columns: 1fr;
  }
}
</style>
