<script lang="ts" setup>
/**
 * Kept for callers that still ask for a blog card: it renders the same
 * editorial row as the Writing archive.
 */
defineProps<{
  path?: string
  title?: string
  date?: string
  description?: string
  image?: string
  alt?: string
  ogImage?: string
  categories?: Array<string>
  tags?: Array<string>
  published?: boolean
}>()
</script>

<template>
  <ArchiveCard v-bind="$props" />
</template>
