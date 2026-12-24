<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { coverImage, type SignalEdition } from '~/data/signal/editions'

const props = defineProps<{
  edition: SignalEdition
  previousEditions?: SignalEdition[]
  linkCover?: boolean
  inlineVideo?: boolean
}>()
const localePath = useLocalePath()
const { locale, t } = useI18n()
const language = computed(() => (locale.value === 'zh' ? 'zh' : 'en'))
const editionPath = computed(() => localePath('/signal/editions/' + props.edition.date))
const videoPanel = ref<HTMLElement>()
const playback = shallowRef<{ start: number; key: number }>()
const selectedIndex = ref(0)

function playBrief(start: number) {
  playback.value = { start, key: (playback.value?.key ?? 0) + 1 }
  videoPanel.value?.focus({ preventScroll: true })
  videoPanel.value?.scrollIntoView({ block: 'start' })
}
const current = computed(() => props.edition.items[selectedIndex.value])
const chapter = computed(() =>
  props.edition.brief?.chapters.find(
    ({ sources }) =>
      sources.includes(current.value.evidence) || sources.includes(current.value.discovery),
  ),
)

function timeLabel(seconds: number) {
  return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0')
}

function briefUrl(videoId: string, start?: number) {
  const query = new URLSearchParams({ v: videoId })
  if (start !== undefined) query.set('t', start + 's')
  return 'https://www.youtube.com/watch?' + query.toString()
}

const domain = (url: string) => new URL(url).hostname.replace(/^www\./, '')

function sourceLabel(url: string) {
  const source = new URL(url)
  const repository = source.pathname.split('/')[2]
  if (source.hostname === 'github.com' && repository) return repository + ' · GitHub'
  return domain(url)
}
</script>

<template>
  <section id="reading-desk" class="issue" aria-labelledby="edition-heading">
    <div class="folio-page">
      <header class="folio-page-head issue-mast">
        <div class="mast-title">
          <NuxtLink :to="localePath('/signal')" class="wordmark">Signal</NuxtLink>
          <span class="folio-meta">{{ t('signal.atlasDesk') }}</span>
        </div>
        <NuxtLink :to="localePath('/signal/editions')" class="sig-link-quiet archive-link">
          {{ t('signal.allEditions') }} <span aria-hidden="true">→</span>
        </NuxtLink>
      </header>

      <div class="issue-body">
        <div class="feature">
          <div class="feature-copy">
            <NuxtLink :to="editionPath" class="folio-meta issue-date">
              <time :datetime="edition.date">{{ edition.date.replaceAll('-', '.') }}</time>
            </NuxtLink>
            <span class="folio-meta issue-byline">
              <span aria-hidden="true">· </span>
              <NuxtLink rel="author" :to="localePath('/about')">Aaron Guo</NuxtLink>
            </span>
            <h1 id="edition-heading" class="folio-title">{{ edition.headline[language] }}</h1>
            <p class="folio-deck issue-intro">{{ edition.intro[language] }}</p>
            <div v-if="edition.brief" class="reading-actions">
              <button
                v-if="inlineVideo"
                type="button"
                class="sig-link"
                aria-controls="edition-video"
                @click="playBrief(0)"
              >
                {{ t('signal.watchBrief') }} · {{ timeLabel(edition.brief.durationSeconds) }}
              </button>
              <a
                v-else
                class="sig-link"
                :href="briefUrl(edition.brief.youtubeId)"
                target="_blank"
                rel="noopener noreferrer"
              >
                {{ t('signal.watchBrief') }} · {{ timeLabel(edition.brief.durationSeconds) }}
                <span aria-hidden="true">↗</span>
              </a>
            </div>
          </div>
          <NuxtLink
            v-if="linkCover"
            :to="editionPath"
            class="cover-entry"
            :aria-label="t('signal.openEdition', { title: edition.headline[language] })"
          >
            <NuxtImg
              class="feature-cover"
              :src="coverImage(edition)"
              alt=""
              width="1200"
              height="800"
              sizes="427:90vw 861:590px"
              fetchpriority="high"
            />
          </NuxtLink>
          <NuxtImg
            v-else
            class="feature-cover"
            :src="coverImage(edition)"
            alt=""
            width="1200"
            height="800"
            sizes="427:90vw 861:590px"
            fetchpriority="high"
          />
        </div>

        <div class="reading-column">
          <h2 id="issue-readings" class="folio-meta reading-label">
            {{ t('signal.editionLabel') }}
          </h2>
          <div class="reading-index" role="group" aria-labelledby="issue-readings">
            <button
              v-for="(item, index) in edition.items"
              :key="item.id"
              type="button"
              :aria-pressed="selectedIndex === index"
              aria-controls="edition-reader"
              @click="selectedIndex = index"
            >
              <span class="pick-num" aria-hidden="true">0{{ index + 1 }}</span>
              <span class="pick-title">{{ item.title[language] }}</span>
            </button>
          </div>
          <article id="edition-reader" aria-live="polite" aria-atomic="true">
            <h3>{{ current.title[language] }}</h3>
            <p class="folio-meta byline">{{ sourceLabel(current.evidence) }}</p>
            <p class="folio-prose reading-copy">{{ current.note[language] }}</p>
            <div class="reading-actions">
              <a
                class="sig-link"
                :href="current.evidence"
                target="_blank"
                rel="noopener noreferrer"
              >
                {{ t('signal.openOriginal') }} <span aria-hidden="true">↗</span>
              </a>
              <template v-if="edition.brief && chapter">
                <button
                  v-if="inlineVideo"
                  type="button"
                  class="sig-link"
                  aria-controls="edition-video"
                  @click="playBrief(chapter.start)"
                >
                  {{ t('signal.watchBriefChapter') }} · {{ timeLabel(chapter.start) }}
                </button>
                <a
                  v-else
                  class="sig-link"
                  :href="briefUrl(edition.brief.youtubeId, chapter.start)"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {{ t('signal.watchBriefChapter') }} · {{ timeLabel(chapter.start) }}
                  <span aria-hidden="true">↗</span>
                </a>
              </template>
              <a
                v-if="current.discovery !== current.evidence"
                class="sig-link-quiet"
                :href="current.discovery"
                target="_blank"
                rel="noopener noreferrer"
              >
                {{
                  domain(current.discovery) === 'x.com'
                    ? t('signal.sourcePost')
                    : domain(current.discovery)
                }}
                <span aria-hidden="true">↗</span>
              </a>
            </div>
          </article>
        </div>
      </div>

      <section
        v-if="inlineVideo && edition.brief"
        id="edition-video"
        ref="videoPanel"
        class="edition-video-panel"
        aria-labelledby="edition-video-title"
        tabindex="-1"
      >
        <div class="edition-video-heading">
          <h2 id="edition-video-title" class="folio-section-title">The AI Brief</h2>
          <span class="folio-meta">{{ timeLabel(edition.brief.durationSeconds) }}</span>
          <a
            class="sig-link"
            :href="briefUrl(edition.brief.youtubeId)"
            target="_blank"
            rel="noopener noreferrer"
          >
            {{ t('home.watchBrief') }} <span aria-hidden="true">↗</span>
          </a>
        </div>
        <SignalEditionVideo
          :video-id="edition.brief.youtubeId"
          :playback="playback"
          @play="playBrief(0)"
        />
      </section>

      <nav
        v-if="previousEditions?.length"
        class="previous-editions"
        aria-labelledby="previous-editions-heading"
      >
        <h2 id="previous-editions-heading">
          <NuxtLink :to="localePath('/signal/editions')" class="sig-link-quiet">
            {{ t('signal.coverArchive') }} <span aria-hidden="true">→</span>
          </NuxtLink>
        </h2>
        <ul>
          <li v-for="issue in previousEditions" :key="issue.date">
            <NuxtLink :to="localePath('/signal/editions/' + issue.date)" class="past-edition">
              <NuxtImg
                :src="coverImage(issue)"
                alt=""
                width="84"
                height="56"
                densities="1x 2x"
                loading="lazy"
              />
              <span>
                <time class="folio-meta" :datetime="issue.date">{{
                  issue.date.replaceAll('-', '.')
                }}</time>
                <span class="past-title">{{ issue.headline[language] }}</span>
              </span>
            </NuxtLink>
          </li>
        </ul>
      </nav>
    </div>
  </section>
</template>

<style scoped src="./reading-desk.css"></style>
