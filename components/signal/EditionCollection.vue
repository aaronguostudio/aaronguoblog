<script setup lang="ts">
import type { SignalCollectionItem } from '~/data/signal/editions'

const props = defineProps<{ items: SignalCollectionItem[] }>()
const { locale, t } = useI18n()
const language = computed(() => (locale.value === 'zh' ? 'zh' : 'en'))
const expanded = ref(false)
const initialCount = 8
const visibleItems = computed(() => expanded.value ? props.items : props.items.slice(0, initialCount))
</script>

<template>
  <section class="collection" aria-labelledby="daily-collection-title">
    <header class="collection-header">
      <h2 id="daily-collection-title">{{ t('signal.dailyCollection') }}</h2>
      <span>{{ t('signal.dailyCollectionCount', { count: items.length }) }}</span>
    </header>
    <ul id="daily-collection-list">
      <li v-for="item in visibleItems" :key="item.url" class="collection-row">
        <a :href="item.url" target="_blank" rel="noopener noreferrer">
          {{ item.title[language] }} <span aria-hidden="true">↗</span>
        </a>
        <div class="collection-meta">
          {{ item.source }} · {{ t('signal.collectionTopics.' + item.topic) }}
        </div>
      </li>
    </ul>
    <button
      v-if="items.length > initialCount"
      class="collection-toggle"
      type="button"
      :aria-expanded="expanded"
      aria-controls="daily-collection-list"
      @click="expanded = !expanded"
    >
      {{ expanded ? t('signal.collapseCollection') : t('signal.expandCollection', { count: items.length }) }}
      <Icon :name="expanded ? 'heroicons:chevron-up' : 'heroicons:chevron-down'" aria-hidden="true" />
    </button>
  </section>
</template>

<style scoped>
.collection {
  max-width: 54rem;
  margin: 0 auto;
  padding: clamp(2rem, 5vw, 3.5rem) 0;
}

.collection-header {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 0.25rem 1rem;
  margin-bottom: 0.7rem;
}

.collection-header h2 {
  font-family: Georgia, 'Songti SC', 'Noto Serif CJK SC', serif;
  font-size: clamp(1.5rem, 3vw, 2rem);
  font-weight: 600;
}

.collection-header span,
.collection-meta {
  color: var(--muted-foreground);
  font-size: 0.82rem;
}

.collection-row {
  padding: 0.8rem 0;
  border-top: 1px solid var(--signal-line);
}

.collection-row a {
  overflow-wrap: anywhere;
  font-weight: 600;
}

.collection-row a:hover,
.collection-row a:focus-visible {
  color: var(--signal-editorial-accent);
  text-decoration: underline;
  text-underline-offset: 0.2em;
}

.collection-meta {
  margin-top: 0.2rem;
}

.collection-toggle {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  border: 1px solid var(--signal-line-strong);
  border-radius: 0.4rem;
  padding: 0.55rem 0.8rem;
  margin-top: 0.6rem;
  font-size: 0.88rem;
  font-weight: 600;
}

.collection-toggle:hover,
.collection-toggle:focus-visible {
  color: var(--signal-editorial-accent);
  border-color: var(--signal-editorial-accent);
}
</style>
