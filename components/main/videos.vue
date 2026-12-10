<script lang="ts" setup>
import { formatListDate, localVideoTitle, videoDay } from '~/utils/home-feed'

const { t, locale } = useI18n()
const localePath = useLocalePath()

// The three newest full-length uploads across the channels. Only these three reach the page payload.
const { data: videos } = await useAsyncData('portfolio-videos', async () => {
  const { default: youtube } = await import('~/data/youtube.json')
  const { default: zhTitles } = await import('~/data/video-titles-zh.json')
  return Object.values(youtube.channels)
    .flatMap((library) => library.videos)
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
    .slice(0, 3)
    .map(({ id, title, publishedAt }) => ({
      id,
      title,
      zhTitle: (zhTitles as Record<string, string>)[id],
      date: videoDay(publishedAt),
    }))
})

const rows = computed(() => {
  const list = videos.value ?? []
  const year = Number(list[0]?.date.slice(0, 4)) || undefined
  return list.map((video) => {
    const { title, series } = localVideoTitle(video.title, locale.value, video.zhTitle)
    return {
      ...video,
      title,
      series: series && /^short film$/i.test(series) ? t('portfolio.films') : series,
      shortDate: formatListDate(video.date, locale.value, year),
      href: 'https://www.youtube.com/watch?v=' + video.id,
    }
  })
})
</script>

<template>
  <section v-if="rows.length" id="videos" class="folio-feed" aria-labelledby="folio-videos-heading">
    <div class="folio-section-head">
      <h2 id="folio-videos-heading">{{ t('navigation.videos') }}</h2>
      <NuxtLink class="folio-more" :to="localePath('/videos')">
        {{ t('portfolio.allVideos') }}
      </NuxtLink>
    </div>
    <ul class="folio-rows" role="list">
      <li v-for="video in rows" :key="video.id">
        <a class="folio-row is-external" :href="video.href" rel="noopener">
          <time :datetime="video.date">{{ video.shortDate }}</time>
          <span class="folio-row-main">
            <span class="folio-row-title">{{ video.title }}</span>
            <span v-if="video.series" class="folio-row-series">{{ video.series }}</span>
          </span>
          <MainExternalMark :label="t('portfolio.opensYouTube')" />
        </a>
      </li>
    </ul>
  </section>
</template>
