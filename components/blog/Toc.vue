<script setup lang="ts">
interface TocLink {
  id: string
  text: string
  depth?: number
  children?: TocLink[]
}

// The article page passes the table of contents it already loaded. Querying the
// collection here ran again in the browser and downloaded the SQLite engine.
const props = withDefaults(defineProps<{ links?: TocLink[] }>(), { links: () => [] })
const links = computed(() => props.links)
const activeId = ref('')

let headingElements: HTMLElement[] = []
let animationFrame: number | undefined

function getActivationOffset() {
  const headerHeight = document.querySelector('header')?.getBoundingClientRect().height ?? 0
  return headerHeight + 16
}

function updateActiveLink() {
  const activationOffset = getActivationOffset()
  const activeHeading = headingElements
    .filter((heading) => heading.getBoundingClientRect().top <= activationOffset)
    .at(-1)

  activeId.value = activeHeading?.id || ''
}

function scheduleActiveLinkUpdate() {
  if (animationFrame !== undefined) return

  animationFrame = window.requestAnimationFrame(() => {
    animationFrame = undefined
    updateActiveLink()
  })
}

function setActiveLink(id: string) {
  activeId.value = id
}

onMounted(async () => {
  await nextTick()
  headingElements = links.value
    .map((link) => document.getElementById(link.id))
    .filter((heading): heading is HTMLElement => heading !== null)

  updateActiveLink()
  window.addEventListener('scroll', scheduleActiveLinkUpdate, { passive: true })
  window.addEventListener('resize', scheduleActiveLinkUpdate)
})

onBeforeUnmount(() => {
  window.removeEventListener('scroll', scheduleActiveLinkUpdate)
  window.removeEventListener('resize', scheduleActiveLinkUpdate)

  if (animationFrame !== undefined) window.cancelAnimationFrame(animationFrame)
})
</script>

<template>
  <nav v-if="links.length" class="wr-toc" :aria-label="$t('blogs.tableOfContent')">
    <h2 class="wr-label">{{ $t('blogs.tableOfContent') }}</h2>
    <ul>
      <li v-for="link in links" :key="link.id">
        <NuxtLink
          :to="`#${link.id}`"
          :aria-current="activeId === link.id ? 'location' : undefined"
          @click="setActiveLink(link.id)"
        >
          {{ link.text }}
        </NuxtLink>
      </li>
    </ul>
  </nav>
</template>
