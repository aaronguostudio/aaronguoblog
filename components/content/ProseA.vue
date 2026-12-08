<script setup lang="ts">
import { siteContentLink, siteContentRel } from '~/utils/site-link'

const { locale } = useI18n()
const props = defineProps({
  href: {
    type: String,
    default: '',
  },
  rel: { type: String, default: undefined },
})

const destination = computed(() => siteContentLink(props.href, locale.value))
const linkRel = computed(() => siteContentRel(props.href, destination.value, props.rel))
const isDownload = computed(() => {
  return /\.(xlsx|xls|csv|pdf|docx|doc|pptx|ppt|zip|tar|gz|md)$/i.test(props.href)
})
</script>

<template>
  <a v-if="isDownload" :href="destination" :rel="linkRel" download><slot /></a>
  <NuxtLink v-else :to="destination" :rel="linkRel" :external="/\.html(?:[?#]|$)/.test(destination)"
    ><slot
  /></NuxtLink>
</template>
