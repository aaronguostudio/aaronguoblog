<script setup lang="ts">
import '~/assets/css/folio-signal.css'
import { coverImage, signalEditions } from '~/data/signal/editions'

const { locale, t } = useI18n()
const localePath = useLocalePath()
const language = computed(() => (locale.value === 'zh' ? 'zh' : 'en'))
useSectionSeo(
  () => 'Signal · ' + t('signal.coverArchive'),
  () => t('signal.editionsSeoDescription'),
)
</script>

<template>
  <main class="signal-page">
    <div class="folio-page sig-archive">
      <header class="folio-page-head sig-archive-head">
        <NuxtLink class="folio-back" :to="localePath('/signal')">
          <span aria-hidden="true">←</span> {{ t('signal.backToSignal') }}
        </NuxtLink>
        <h1 class="folio-title">{{ t('signal.coverArchive') }}</h1>
        <p class="folio-deck">{{ t('signal.atlasDesk') }}</p>
      </header>

      <ol class="sig-archive-list">
        <li v-for="issue in signalEditions" :key="issue.date">
          <NuxtLink :to="localePath('/signal/editions/' + issue.date)" class="sig-archive-row">
            <NuxtImg
              :src="coverImage(issue)"
              alt=""
              width="1200"
              height="800"
              sizes="640:88px 641:168px"
              loading="lazy"
            />
            <div class="min-w-0">
              <time class="folio-meta" :datetime="issue.date">
                {{ issue.date.replaceAll('-', '.') }}
              </time>
              <h2>{{ issue.headline[language] }}</h2>
              <p>{{ issue.signal?.claim[language] || issue.intro[language] }}</p>
            </div>
            <span class="sig-archive-arrow" aria-hidden="true">→</span>
          </NuxtLink>
        </li>
      </ol>
    </div>
  </main>
</template>
