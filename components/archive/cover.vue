<script setup lang="ts">
defineProps<{ src: string }>()
</script>

<template>
  <NuxtImg
    class="writing-cover"
    :src="src"
    width="208"
    sizes="112px 480:140px 800:164px 1024:208px"
    densities="1x 2x"
    format="webp"
    loading="lazy"
    alt=""
  />
</template>

<style scoped>
.writing-cover {
  display: block;
  width: clamp(8rem, 16vw, 13rem);
  height: auto;
  aspect-ratio: auto 16 / 9;
  border-radius: 0.35rem;
}
@media (max-width: 650px) {
  .writing-cover {
    width: clamp(5.75rem, 27vw, 8.75rem);
  }
}
</style>
