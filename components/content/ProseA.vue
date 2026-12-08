<script setup lang="ts">
import { siteContentLink } from '~/utils/site-link'

const { locale } = useI18n()
const props = defineProps({
  href: {
    type: String,
    default: '',
  },
})

const destination = computed(() => siteContentLink(props.href, locale.value))
const isDownload = computed(() => {
  return /\.(xlsx|xls|csv|pdf|docx|doc|pptx|ppt|zip|tar|gz|md)$/i.test(props.href)
})
</script>

<template>
  <a v-if="isDownload" :href="destination" download><slot /></a>
  <NuxtLink v-else :to="destination" :external="/\.html(?:[?#]|$)/.test(destination)"
    ><slot
  /></NuxtLink>
</template>
