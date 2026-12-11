<script setup lang="ts">
const props = defineProps({
  src: {
    type: String,
    default: '',
  },
  alt: {
    type: String,
    default: '',
  },
  width: {
    type: [String, Number],
    default: undefined,
  },
  height: {
    type: [String, Number],
    default: undefined,
  },
})

// The image optimizer flattens animated images to their first frame,
// so files named *-anim.webp (or -anim-zh.webp) and GIFs are served untouched.
const isAnimated = computed(() => {
  const path = props.src.split('?')[0] ?? ''
  return /-anim(-[a-z]{2})?\.(webp|gif|png)$/i.test(path) || /\.gif$/i.test(path)
})
</script>

<template>
  <img
    v-if="isAnimated"
    :src="src"
    :alt="alt"
    :width="width"
    :height="height"
    loading="lazy"
    decoding="async"
  >
  <NuxtImg
    v-else
    :src="src"
    :alt="alt"
    :width="width"
    :height="height"
    loading="lazy"
    sizes="xs:100vw sm:90vw md:80vw lg:896px"
  />
</template>
