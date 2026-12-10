<script setup lang="ts">
// The ↗ that marks a link leaving the site. Internal links never carry it.
defineProps<{ label?: string; size?: number }>()
</script>

<template>
  <svg
    class="folio-external"
    :role="label ? 'img' : undefined"
    :aria-label="label || undefined"
    :aria-hidden="label ? undefined : 'true'"
    :width="size || 12"
    :height="size || 12"
    viewBox="0 0 12 12"
    fill="none"
    stroke="currentColor"
    stroke-width="1.3"
  >
    <path d="M3.5 8.5l5-5M4.5 3.5h4v4" />
  </svg>
</template>
