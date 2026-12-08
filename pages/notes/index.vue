<script setup lang="ts">
import type { NoteCardData, NoteContentItem } from '~/utils/notes'
import { prepareNotes } from '~/utils/notes'
import { useSeo } from '~/utils/seo'

const { locale, t } = useI18n()

const { data } = await useAsyncData('all-builder-notes', () =>
  Promise.all([queryCollection('notesEn').all(), queryCollection('notesZh').all()]),
)

const notes = computed(() => {
  if (!data.value) return []

  const items = data.value[locale.value === 'zh' ? 1 : 0] as unknown as NoteContentItem[]
  return prepareNotes(items, { includeDrafts: process.env.NODE_ENV !== 'production' })
})

const notesByYear = computed(() => {
  return notes.value.reduce<Array<{ year: string; notes: NoteCardData[] }>>((groups, note) => {
    const year = note.date.slice(0, 4) || '—'
    const existingGroup = groups.find((group) => group.year === year)

    if (existingGroup) existingGroup.notes.push(note)
    else groups.push({ year, notes: [note] })

    return groups
  }, [])
})

const canonicalPath = computed(() => (locale.value === 'zh' ? '/zh/notes' : '/notes'))

useSeo({
  title: t('notes.title'),
  description: t('notes.description'),
  url: canonicalPath.value,
  locale: locale.value === 'zh' ? 'zh_CN' : 'en_US',
})

defineOgImageComponent('Note', {
  title: t('notes.title'),
  description: t('notes.description'),
  number: t('notes.ongoing'),
})
</script>

<template>
  <main class="folio-page wr-page">
    <header class="folio-page-head">
      <p class="folio-meta">{{ t('notes.eyebrow') }}</p>
      <h1 id="notes-title" class="folio-title">{{ t('notes.title') }}</h1>
      <p class="folio-deck">{{ t('notes.description') }}</p>
    </header>

    <div v-if="notes.length" role="region" :aria-label="t('notes.archiveLabel')">
      <section v-for="group in notesByYear" :key="group.year" class="wr-year">
        <h2 class="folio-section-title">{{ group.year }}</h2>
        <div>
          <NotesCard
            v-for="(note, index) in group.notes"
            :key="note.path"
            :note="note"
            :index="index"
          />
        </div>
      </section>
    </div>

    <p v-else class="wr-empty">{{ t('notes.empty') }}</p>

    <aside class="wr-rules wr-year" aria-labelledby="notes-rules-title">
      <h2 id="notes-rules-title" class="wr-label">{{ t('notes.whatLivesHere') }}</h2>
      <ol>
        <li>{{ t('notes.ruleClaim') }}</li>
        <li>{{ t('notes.ruleObservation') }}</li>
        <li>{{ t('notes.ruleImplication') }}</li>
      </ol>
    </aside>
  </main>
</template>

<style src="~/assets/css/folio-writing.css"></style>
