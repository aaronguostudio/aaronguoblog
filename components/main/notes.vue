<script setup lang="ts">
import { prepareNotes } from '~/utils/notes'

const { locale, t } = useI18n()
const localePath = useLocalePath()
const collection = locale.value === 'zh' ? 'notesZh' : 'notesEn'
const { data: notes } = await useAsyncData('portfolio-' + collection, async () => {
  const entries = await queryCollection(collection)
    .where('published', '=', true)
    .order('date', 'DESC')
    .limit(2)
    .select('path', 'title', 'hook', 'summary', 'date', 'published')
    .all()
  return prepareNotes(entries)
})
</script>

<template>
  <section
    v-if="notes?.length"
    id="notes"
    class="folio-notes"
    aria-labelledby="folio-notes-heading"
  >
    <div class="folio-section-head">
      <h2 id="folio-notes-heading">{{ t('portfolio.notes') }}</h2>
      <NuxtLink class="folio-more" :to="localePath('/notes')">
        {{ t('portfolio.allNotes') }} <span aria-hidden="true">↗</span>
      </NuxtLink>
    </div>
    <div class="folio-note-grid">
      <NuxtLink
        v-for="note in notes"
        :key="note.path"
        class="folio-note"
        :to="localePath(note.path)"
      >
        <time :datetime="note.date">{{ note.date }}</time>
        <h3>{{ note.title }}</h3>
        <p>{{ note.summary || note.hook }}</p>
      </NuxtLink>
    </div>
  </section>
</template>
