<script lang="ts" setup>
import { coverImage, signalEditions } from '~/data/signal/editions'

const { t, locale } = useI18n()
const localePath = useLocalePath()
const language = computed(() => (locale.value === 'zh' ? 'zh' : 'en'))
const latestEdition = signalEditions[0]
</script>

<template>
  <section
    v-if="latestEdition"
    id="signal"
    class="folio-notes"
    aria-labelledby="folio-signal-heading"
  >
    <div class="folio-section-head">
      <h2 id="folio-signal-heading">
        <NuxtLink :to="localePath('/signal')">{{ t('navigation.signal') }}</NuxtLink>
      </h2>
      <NuxtLink class="folio-more" :to="localePath('/signal/editions')">
        {{ t('signal.allEditions') }} <span aria-hidden="true">↗</span>
      </NuxtLink>
    </div>
    <NuxtLink
      class="folio-note signal-pick"
      :to="localePath('/signal/editions/' + latestEdition.date)"
    >
      <div>
        <time :datetime="latestEdition.date">{{ latestEdition.date }}</time>
        <h3>{{ latestEdition.headline[language] }}</h3>
        <p>{{ (latestEdition.signal?.claim || latestEdition.intro)[language] }}</p>
      </div>
      <img
        :src="coverImage(latestEdition)"
        alt=""
        width="144"
        height="96"
        loading="lazy"
        decoding="async"
      />
    </NuxtLink>
  </section>
</template>

<style scoped>
.signal-pick {
  display: grid;
  grid-template-columns: minmax(0, 1fr) clamp(4.8rem, 9vw, 8.5rem);
  align-items: center;
  gap: clamp(1rem, 2.4vw, 2rem);
}
.signal-pick img {
  width: 100%;
  aspect-ratio: 3 / 2;
  object-fit: cover;
  border-radius: 0.35rem;
}
</style>
