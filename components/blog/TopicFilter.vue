<script setup lang="ts">
import { useI18n } from 'vue-i18n'

const { t } = useI18n()

interface Props {
  selectedTopics: string[]
}

const props = defineProps<Props>()

const emit = defineEmits<{
  'update:selectedTopics': [topics: string[]]
}>()

// Define available topics
const availableTopics = [
  { id: 'ai-native', label: 'AI Native' },
  { id: 'execution', label: 'Execution' },
  { id: 'building-in-public', label: 'Building in Public' },
]

function toggleTopic(topicId: string) {
  const currentTopics = [...props.selectedTopics]
  const index = currentTopics.indexOf(topicId)

  if (index > -1) {
    // Remove topic if already selected
    currentTopics.splice(index, 1)
  } else {
    // Add topic if not selected
    currentTopics.push(topicId)
  }

  emit('update:selectedTopics', currentTopics)
}

function clearAll() {
  emit('update:selectedTopics', [])
}

function isSelected(topicId: string) {
  return props.selectedTopics.includes(topicId)
}
</script>

<template>
  <section class="wr-filter">
    <h3 class="wr-label">{{ t('blogs.filterByTopic') }}</h3>

    <ul class="wr-filter-list">
      <li v-for="topic in availableTopics" :key="topic.id">
        <button
          type="button"
          class="wr-filter-option"
          :aria-pressed="isSelected(topic.id)"
          @click="toggleTopic(topic.id)"
        >
          <span>{{ topic.label }}</span>
        </button>
      </li>
    </ul>

    <p v-if="selectedTopics.length > 0" class="wr-filter-status">
      <span>{{ selectedTopics.length }} {{ t('categories.selected') }}</span>
      <button type="button" class="wr-quiet-link" @click="clearAll">
        {{ t('categories.clearAll') }}
      </button>
    </p>
  </section>
</template>
