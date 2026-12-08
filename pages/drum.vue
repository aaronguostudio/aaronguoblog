<script setup lang="ts">
const localePath = useLocalePath()
await navigateTo(localePath('/videos'), { redirectCode: 301 })
</script>

<template>
  <div />
</template>
