<script setup lang="ts">
import type { SignalCollectionItem } from '~/data/signal/editions'

const props = defineProps<{ items: SignalCollectionItem[] }>()
const { locale, t } = useI18n()
const language = computed(() => (locale.value === 'zh' ? 'zh' : 'en'))
const expanded = ref(false)
const initialCount = 8
const visibleItems = computed(() =>
  expanded.value ? props.items : props.items.slice(0, initialCount),
)
</script>

<template>
  <section class="collection" aria-labelledby="daily-collection-title">
    <header class="collection-header">
      <h2 id="daily-collection-title" class="folio-section-title">
        {{ t('signal.dailyCollection') }}
      </h2>
      <span class="folio-meta">{{
        t('signal.dailyCollectionCount', { count: items.length })
      }}</span>
    </header>
    <div>
      <ul id="daily-collection-list" class="sig-list">
        <li v-for="item in visibleItems" :key="item.url" class="collection-row">
          <a class="sig-link" :href="item.url" target="_blank" rel="noopener noreferrer">
            {{ item.title[language] }} <span aria-hidden="true">↗</span>
          </a>
          <div class="folio-meta collection-meta">
            {{ item.source }} · {{ t('signal.collectionTopics.' + item.topic) }}
          </div>
        </li>
      </ul>
      <button
        v-if="items.length > initialCount"
        class="sig-button collection-toggle"
        type="button"
        :aria-expanded="expanded"
        aria-controls="daily-collection-list"
        @click="expanded = !expanded"
      >
        {{
          expanded
            ? t('signal.collapseCollection')
            : t('signal.expandCollection', { count: items.length })
        }}
        <Icon
          :name="expanded ? 'heroicons:chevron-up' : 'heroicons:chevron-down'"
          aria-hidden="true"
        />
      </button>
    </div>
  </section>
</template>

<style scoped>
.collection {
  display: grid;
  gap: 1.25rem 2.5rem;
  padding-block: clamp(2rem, 4.5vw, 3.4rem);
  border-top: 1px solid var(--sig-rule);
}

@media (min-width: 820px) {
  .collection {
    grid-template-columns: minmax(10rem, 0.32fr) minmax(0, 1fr);
    align-items: start;
  }
}

.collection-header {
  display: grid;
  gap: 0.35rem;
}

.collection-row {
  padding-block: 0.95rem;
}

.collection-row a {
  font-size: 0.96rem;
  font-weight: 560;
  line-height: 1.45;
  overflow-wrap: anywhere;
}

.collection-meta {
  margin-top: 0.25rem;
}

.collection-toggle {
  margin-top: 1.1rem;
}
</style>
