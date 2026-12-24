<script setup lang="ts">
import type { NuxtError } from '#app'

defineProps<{ error: NuxtError }>()
</script>

<template>
  <NuxtLayout name="default"
    ><MainPageError :status="error.status" :path="error.url"
  /></NuxtLayout>
</template>
