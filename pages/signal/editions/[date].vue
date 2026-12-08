<script setup lang="ts">
import '~/assets/css/folio-signal.css'
import { coverImage, signalEditions } from '~/data/signal/editions'
import { useSeo } from '~/utils/seo'

definePageMeta({ key: (route) => route.path })
const route = useRoute()
const localePath = useLocalePath()
const { locale, t } = useI18n()
const editionIndex = signalEditions.findIndex((issue) => issue.date === route.params.date)
const edition = signalEditions[editionIndex]
if (!edition) throw createError({ statusCode: 404, statusMessage: 'Signal edition not found' })
const newerEdition = editionIndex > 0 ? signalEditions[editionIndex - 1] : null
const olderEdition =
  editionIndex < signalEditions.length - 1 ? signalEditions[editionIndex + 1] : null
const language = computed(() => (locale.value === 'zh' ? 'zh' : 'en'))
const pagerLabels = computed(() =>
  language.value === 'zh'
    ? { older: '更早一期', newer: '较新一期' }
    : { older: 'Older edition', newer: 'Newer edition' },
)
useSeo({
  title: edition.headline[language.value] + ' · Signal',
  description: edition.intro[language.value],
  image: coverImage(edition),
  url: route.path,
  locale: language.value === 'zh' ? 'zh_CN' : 'en_US',
  type: 'article',
  publishedTime: edition.date,
})
</script>

<template>
  <main class="signal-page">
    <SignalReadingDesk :edition="edition" inline-video />
    <div class="folio-page">
      <SignalEditionFinding :edition="edition" />
      <SignalEditionCollection v-if="edition.collection?.length" :items="edition.collection" />

      <nav class="sig-issue-pager" :aria-label="t('signal.coverArchive')">
        <div>
          <NuxtLink v-if="olderEdition" :to="localePath('/signal/editions/' + olderEdition.date)">
            <span class="folio-meta"
              >← {{ pagerLabels.older }} · {{ olderEdition.date.replaceAll('-', '.') }}</span
            >
            <span class="sig-pager-title">{{ olderEdition.headline[language] }}</span>
          </NuxtLink>
        </div>

        <NuxtLink :to="localePath('/signal/editions')" class="sig-link-quiet">
          {{ t('signal.allEditions') }}
        </NuxtLink>

        <div class="sig-issue-pager-next">
          <NuxtLink v-if="newerEdition" :to="localePath('/signal/editions/' + newerEdition.date)">
            <span class="folio-meta"
              >{{ pagerLabels.newer }} · {{ newerEdition.date.replaceAll('-', '.') }} →</span
            >
            <span class="sig-pager-title">{{ newerEdition.headline[language] }}</span>
          </NuxtLink>
        </div>
      </nav>
    </div>
  </main>
</template>
