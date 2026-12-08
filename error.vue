<script setup lang="ts">
import type { NuxtError } from '#app'

defineProps<{ error: NuxtError }>()
</script>

<template>
  <NuxtLayout name="default"
    ><MainPageError :status="error.statusCode" :path="error.url"
  /></NuxtLayout>
</template>
