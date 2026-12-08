<script setup lang="ts">
const { t } = useI18n()
</script>

<template>
  <header class="folio-page-head">
    <h1 class="folio-title">{{ t('blogs.title') }}</h1>
    <p class="folio-deck">{{ t('blogs.description') }}</p>
  </header>
</template>
