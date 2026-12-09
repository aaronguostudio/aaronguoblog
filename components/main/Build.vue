<script setup lang="ts">
import type { BuildProject } from '~/composables/useBuildProjects'

const { t, locale } = useI18n()
const localePath = useLocalePath()
const sound = useVideoSound()
const { data } = await useBuildProjects()
const featuredProjects = computed(() =>
  (data.value?.[locale.value === 'zh' ? 'zh' : 'en'] ?? []).filter(
    (project) => project.featured && project.portfolioCover,
  ),
)
const previewing = ref<string | null>(null)

function previewProject(event: PointerEvent, project: BuildProject) {
  if (
    project.portfolioClip &&
    event.pointerType === 'mouse' &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    previewing.value = project.slug
  }
}
</script>

<template>
  <section
    v-if="featuredProjects.length"
    id="work"
    class="folio-work"
    aria-labelledby="folio-work-heading"
  >
    <div class="folio-section-head">
      <h2 id="folio-work-heading">{{ t('portfolio.work') }}</h2>
      <NuxtLink prefetch-on="interaction" class="folio-more" :to="localePath('/build')">
        {{ t('portfolio.allWork') }} <span aria-hidden="true">↗</span>
      </NuxtLink>
    </div>
    <div class="folio-projects">
      <NuxtLink
        prefetch-on="interaction"
        v-for="project in featuredProjects"
        :key="project.slug"
        :data-project="project.slug"
        :external="!project.caseStudy"
        :to="localePath(project.caseStudy || { path: '/build', hash: '#' + project.slug })"
        class="folio-project"
        @pointerenter="previewProject($event, project)"
        @pointerleave="previewing = null"
      >
        <div class="folio-project-art">
          <img
            :src="project.portfolioCover"
            :class="{ 'folio-project-cutout': project.mediaFit === 'contain' }"
            :alt="project.portfolioCoverAlt || ''"
            width="1120"
            height="700"
            decoding="async"
            loading="lazy"
          />
          <video
            v-if="previewing === project.slug && project.portfolioClip"
            :src="project.portfolioClip"
            :poster="project.portfolioCover"
            autoplay
            :muted="!sound"
            playsinline
            loop
            aria-hidden="true"
            @error="previewing = null"
          />
        </div>
        <div class="folio-project-caption">
          <h3>{{ project.name }}</h3>
          <span aria-hidden="true">↗</span>
        </div>
        <p>{{ project.cardSummary || project.description }}</p>
      </NuxtLink>
    </div>
  </section>
</template>
