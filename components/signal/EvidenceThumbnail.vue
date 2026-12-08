<script setup lang="ts">
import type { VNode } from 'vue'

defineProps<{ image?: string }>()

const loadedImage = ref<HTMLImageElement | null>(null)
const imageElement = ref<HTMLImageElement | null>(null)
const showImage = computed(
  () => imageElement.value !== null && loadedImage.value === imageElement.value,
)

// Cached or broken images can finish before Vue hydrates the row.
function checkImage(vnode: VNode) {
  const image = vnode.el as HTMLImageElement
  if (image.complete && image.naturalWidth > 0) loadedImage.value = image
}

function onLoad(event: Event) {
  loadedImage.value = event.currentTarget as HTMLImageElement
}
</script>

<template>
  <span aria-hidden="true" class="sig-thumb" :class="{ 'has-image': Boolean(image) }">
    <Icon v-if="!showImage" name="heroicons:arrow-up-right" class="sig-thumb-arrow" />
    <img
      v-if="image"
      :key="image"
      ref="imageElement"
      :src="image"
      :class="{ invisible: !showImage }"
      alt=""
      width="64"
      height="64"
      loading="lazy"
      referrerpolicy="no-referrer"
      @vue:mounted="checkImage"
      @load="onLoad"
      @error="loadedImage = null"
    />
  </span>
</template>

<style scoped>
.sig-thumb {
  position: relative;
  display: grid;
  place-items: center;
  width: 1.25rem;
  height: 1.25rem;
  color: var(--sig-soft);
  flex: none;
}

.sig-thumb.has-image {
  width: 4rem;
  height: 4rem;
}

.sig-thumb-arrow {
  width: 1rem;
  height: 1rem;
}

.sig-thumb img {
  position: absolute;
  inset: 0;
  width: 4rem;
  height: 4rem;
  border-radius: 0.3rem;
  border: 1px solid var(--sig-rule);
  object-fit: cover;
}
</style>
