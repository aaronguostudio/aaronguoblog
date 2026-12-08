<script setup lang="ts">
const route = useRoute()
const { locale } = useI18n()
const { path } = route

// Determine the correct collection and content path
const collection = computed(() => locale.value)

// Transform the URL path to the content path
const contentPath = computed(() => {
  // Extract the blog slug from the URL path
  let blogSlug = path

  // Remove language prefix if present
  if (path.startsWith('/zh/blogs/')) {
    blogSlug = path.replace('/zh/blogs/', '')
  } else if (path.startsWith('/blogs/')) {
    blogSlug = path.replace('/blogs/', '')
  }

  // Construct the content path based on the collection and slug
  return `/blogs/${collection.value}/${blogSlug}`
})

const articles = await queryCollection(collection.value as 'en' | 'zh')
  .path(contentPath.value)
  .first()

const links = articles?.body?.toc?.links || []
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
  headingElements = links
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
