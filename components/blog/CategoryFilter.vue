<script setup lang="ts">
import { getBlogCategoryLabel } from '~/utils/blog-taxonomy'
import { useI18n } from 'vue-i18n'

const { t, locale } = useI18n()

// Props for the component
interface Props {
  allCategories: Map<string, number>
  selectedCategories: string[]
}

const props = defineProps<Props>()
const emit = defineEmits(['update:selectedCategories'])

// Toggle category selection
const toggleCategory = (category: string) => {
  const currentSelected = [...props.selectedCategories]
  const index = currentSelected.indexOf(category)

  if (index === -1) {
    // Add category if not already selected
    currentSelected.push(category)
  } else {
    // Remove category if already selected
    currentSelected.splice(index, 1)
  }

  emit('update:selectedCategories', currentSelected)
}

// Check if a category is selected
const isCategorySelected = (category: string) => {
  return props.selectedCategories.includes(category)
}

const categoryLabel = (category: string) => getBlogCategoryLabel(category, locale.value)

// Computed properties for translations
const categoriesTitle = computed(() => t('categories.title'))
const filterDescription = computed(() => t('categories.filterDescription'))
const selectedText = computed(() => t('categories.selected'))
const clearAllText = computed(() => t('categories.clearAll'))

// Method to clear all selected categories
const clearAllCategories = () => {
  emit('update:selectedCategories', [])
}
</script>

<template>
  <section class="wr-filter">
    <h2 class="wr-label">{{ categoriesTitle }}</h2>
    <p class="wr-filter-hint">{{ filterDescription }}</p>

    <ul class="wr-filter-list">
      <li v-for="[category, count] in props.allCategories" :key="category">
        <button
          type="button"
          class="wr-filter-option"
          :aria-pressed="isCategorySelected(category)"
          @click="toggleCategory(category)"
        >
          <span>{{ categoryLabel(category) }}</span>
          <span class="wr-filter-count">{{ count }}</span>
        </button>
      </li>
    </ul>

    <p v-if="props.selectedCategories.length > 0" class="wr-filter-status">
      <span>{{ props.selectedCategories.length }} {{ selectedText }}</span>
      <button type="button" class="wr-quiet-link" @click="clearAllCategories">
        {{ clearAllText }}
      </button>
    </p>
  </section>
</template>
