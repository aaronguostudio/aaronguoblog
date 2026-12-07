<script setup lang="ts">
const { t } = useI18n()
const localePath = useLocalePath()
</script>

<template>
  <section class="folio-hero" aria-labelledby="folio-name">
    <div class="folio-intro">
      <i18n-t id="folio-name" keypath="portfolio.intro" tag="h1" scope="global">
        <template #name><em>Aaron Guo</em></template>
      </i18n-t>
      <p class="folio-interests">{{ t('portfolio.interests') }}</p>
      <i18n-t keypath="portfolio.current" tag="p" class="folio-current" scope="global">
        <template #vinci>
          <NuxtLink :to="localePath('/build/vinci')" class="folio-inline-project">
            <img src="/projects/vinci/avatar.webp" width="25" height="25" alt="" />
            Vinci
          </NuxtLink>
        </template>
      </i18n-t>
      <i18n-t keypath="portfolio.writingLine" tag="p" class="folio-writing-invite" scope="global">
        <template #essays>
          <NuxtLink :to="localePath('/blogs')">{{ t('portfolio.readMyWriting') }}</NuxtLink>
        </template>
      </i18n-t>
    </div>

    <nav class="folio-objects" :aria-label="t('portfolio.interestLinks')">
      <NuxtLink
        class="folio-object object-rover"
        :to="localePath('/blogs/building-orbit-courier')"
        :aria-label="t('portfolio.roverLink')"
      >
        <span class="object-art">
          <img src="/portfolio/rover.webp" width="438" height="440" alt="" />
        </span>
        <span class="object-caption">Orbit Courier <span aria-hidden="true">→</span></span>
      </NuxtLink>
      <a
        class="folio-object object-drums"
        href="https://www.youtube.com/watch?v=jkl_v7qkvsA"
        :aria-label="t('portfolio.drumLink')"
      >
        <span class="object-art">
          <img src="/portfolio/cymbals.webp" width="440" height="389" alt="" />
        </span>
        <span class="object-caption"
          >{{ t('portfolio.drums') }} <span aria-hidden="true">↗</span></span
        >
      </a>
      <a
        class="folio-object object-film"
        href="https://www.youtube.com/watch?v=uqqumZesB4c"
        :aria-label="t('portfolio.filmLink')"
      >
        <span class="object-art">
          <span class="folio-film-mount">
            <img src="/portfolio/getaway-frame.webp" width="440" height="248" alt="" />
            <span aria-hidden="true" class="folio-film-title">Getaway</span>
          </span>
        </span>
        <span class="object-caption"
          >{{ t('portfolio.films') }} <span aria-hidden="true">↗</span></span
        >
      </a>
      <NuxtLink
        class="folio-object object-notebook"
        :to="localePath('/notes')"
        :aria-label="t('portfolio.notebookLink')"
      >
        <span class="object-art">
          <img src="/portfolio/notebook.webp" width="347" height="440" alt="" />
        </span>
        <span class="object-caption"
          >{{ t('portfolio.notes') }} <span aria-hidden="true">→</span></span
        >
      </NuxtLink>
    </nav>
  </section>
</template>
