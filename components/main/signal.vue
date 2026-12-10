<script lang="ts" setup>
import { signalEditions } from '~/data/signal/editions'
import { formatListDate } from '~/utils/home-feed'
import { smartQuotes } from '~/utils/markdown/smart-quotes'

const { t, locale } = useI18n()
const localePath = useLocalePath()
const language = computed(() => (locale.value === 'zh' ? 'zh' : 'en'))
const latest = signalEditions.slice(0, 3)
const year = Number(latest[0]?.date.slice(0, 4)) || undefined
</script>

<template>
  <section v-if="latest.length" id="signal" class="folio-feed" aria-labelledby="folio-signal-heading">
    <div class="folio-section-head">
      <h2 id="folio-signal-heading">{{ t('navigation.signal') }}</h2>
      <NuxtLink class="folio-more" :to="localePath('/signal/editions')">
        {{ t('portfolio.allEditions', { count: signalEditions.length }) }}
      </NuxtLink>
    </div>
    <ul class="folio-rows" role="list">
      <li v-for="edition in latest" :key="edition.date">
        <NuxtLink class="folio-row" :to="localePath('/signal/editions/' + edition.date)">
          <time :datetime="edition.date">{{ formatListDate(edition.date, locale, year) }}</time>
          <span class="folio-row-title">{{ smartQuotes(edition.headline[language]) }}</span>
        </NuxtLink>
      </li>
    </ul>
  </section>
</template>
