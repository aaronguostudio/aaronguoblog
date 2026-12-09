<script setup lang="ts">
import type { NoteCardData } from '~/utils/notes'
import { formatNoteDate, formatNoteNumber } from '~/utils/notes'

const props = withDefaults(
  defineProps<{
    note: NoteCardData
    index?: number
  }>(),
  {
    index: 0,
  },
)

const { locale, t } = useI18n()
const localePath = useLocalePath()

const formattedDate = computed(() =>
  formatNoteDate(props.note.date, locale.value === 'zh' ? 'zh-CN' : 'en-US'),
)
const noteNumber = computed(() => formatNoteNumber(props.note.number, props.index))
const linkLabel = computed(() => t('notes.linkToNote', { title: props.note.title }))
</script>

<template>
  <article data-testid="note-card" class="wr-note">
    <p class="folio-meta wr-meta-row">
      <time :datetime="note.date">{{ formattedDate }}</time>
      <span>{{ t('notes.noteLabel') }} {{ noteNumber }}</span>
    </p>

    <h3>
      <NuxtLink :to="localePath(note.path)">{{ note.title }}</NuxtLink>
    </h3>

    <p class="wr-note-hook">{{ note.hook }}</p>
    <p class="wr-note-summary">{{ note.summary }}</p>

    <footer class="folio-meta wr-meta-row wr-note-foot">
      <span>{{ note.topics.join(' · ') }}</span>
      <NuxtLink
        :to="localePath(note.path)"
        class="wr-note-permalink"
        :aria-label="linkLabel"
        :title="linkLabel"
      >
        <Icon name="heroicons:link" size="17" aria-hidden="true" />
      </NuxtLink>
    </footer>
  </article>
</template>
