<script setup lang="ts">
defineProps<{
  youtube?: string
  audio?: string
}>()

const { locale } = useI18n()
const copy = computed(() =>
  locale.value === 'zh'
    ? { youtube: '在 YouTube 观看', audio: '收听音频' }
    : { youtube: 'Watch on YouTube', audio: 'Listen to Audio' },
)
</script>

<template>
  <div v-if="youtube || audio" class="wr-media">
    <a v-if="youtube" :href="youtube" target="_blank" rel="noopener noreferrer" class="wr-link">
      <Icon name="simple-icons:youtube" aria-hidden="true" />
      {{ copy.youtube }} <span aria-hidden="true">↗</span>
    </a>
    <a v-if="audio" :href="audio" target="_blank" rel="noopener noreferrer" class="wr-link">
      <Icon name="heroicons:musical-note" aria-hidden="true" />
      {{ copy.audio }} <span aria-hidden="true">↗</span>
    </a>
  </div>
</template>
