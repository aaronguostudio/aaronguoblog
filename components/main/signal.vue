<script lang="ts" setup>
import { signalEditions } from '~/data/signal/editions'

const { t, locale } = useI18n()
const localePath = useLocalePath()
const language = computed(() => (locale.value === 'zh' ? 'zh' : 'en'))
const edition = signalEditions[0]
</script>

<template>
  <section
    v-if="edition"
    id="signal"
    class="folio-notes folio-signal"
    aria-labelledby="folio-signal-heading"
  >
    <div class="folio-section-head">
      <h2 id="folio-signal-heading">{{ t('navigation.signal') }}</h2>
      <NuxtLink class="folio-more" :to="localePath('/signal')">
        {{ t('signal.viewAll') }} <span aria-hidden="true">↗</span>
      </NuxtLink>
    </div>
    <NuxtLink class="folio-note" :to="localePath('/signal/editions/' + edition.date)">
      <time :datetime="edition.date">{{ edition.date }}</time>
      <h3>{{ edition.headline[language] }}</h3>
      <p>{{ (edition.signal?.claim || edition.intro)[language] }}</p>
    </NuxtLink>
  </section>
</template>

<style scoped>
.folio-signal .folio-note {
  max-width: 44rem;
}
</style>
