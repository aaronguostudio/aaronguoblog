<script setup lang="ts">
import { smartQuotes } from '~/utils/markdown/smart-quotes'

interface TocLink {
  id: string
  text: string
  depth?: number
  children?: TocLink[]
}

// The article page passes the table of contents it already loaded. Querying the
// collection here ran again in the browser and downloaded the SQLite engine.
// `rail` is the sticky column beside the essay; `fold` is the one-line "On this page"
// that opens on phones and tablets.
const props = withDefaults(defineProps<{ links?: TocLink[]; variant?: 'rail' | 'fold' }>(), {
  links: () => [],
  variant: 'rail',
})
const links = computed(() => props.links)
const activeId = ref('')
const fold = ref<HTMLDetailsElement | null>(null)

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
  if (fold.value) fold.value.open = false
}

onMounted(async () => {
  if (props.variant !== 'rail') return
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
  <nav
    v-if="links.length && variant === 'rail'"
    class="wr-toc"
    :aria-label="$t('blogs.tableOfContent')"
  >
    <p class="wr-toc-label">{{ $t('blogs.tableOfContent') }}</p>
    <ul>
      <li v-for="link in links" :key="link.id">
        <NuxtLink
          :to="`#${link.id}`"
          :aria-current="activeId === link.id ? 'location' : undefined"
          @click="setActiveLink(link.id)"
        >
          {{ smartQuotes(link.text) }}
        </NuxtLink>
      </li>
    </ul>
  </nav>
  <details v-else-if="links.length" ref="fold" class="wr-toc-fold">
    <summary>
      <span>{{ $t('blogs.tableOfContent') }}</span>
      <svg
        aria-hidden="true"
        width="14"
        height="14"
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        stroke-width="1.5"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <path d="M4 6l4 4 4-4" />
      </svg>
    </summary>
    <nav :aria-label="$t('blogs.tableOfContent')">
      <ul>
        <li v-for="link in links" :key="link.id">
          <NuxtLink :to="`#${link.id}`" @click="setActiveLink(link.id)">{{
            smartQuotes(link.text)
          }}</NuxtLink>
        </li>
      </ul>
    </nav>
  </details>
</template>
