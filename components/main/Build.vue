<script setup lang="ts">
import type { BuildProject } from '~/composables/useBuildProjects'

const { t, locale } = useI18n()
const localePath = useLocalePath()
const sound = useVideoSound()
const { data } = await useBuildProjects()
const projects = computed(() => data.value?.[locale.value === 'zh' ? 'zh' : 'en'] ?? [])
const featuredProjects = computed(() =>
  projects.value.filter((project) => project.featured && project.portfolioCover),
)
// What each card says it is, beside its name.
const projectKinds: Record<string, string> = {
  vinci: 'portfolio.macApp',
  'orbit-courier': 'portfolio.browserGame',
  'aaron-skills': 'portfolio.openSource',
  'drum-next': 'portfolio.iosApp',
}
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
        {{ t('portfolio.allProjects', { count: projects.length }) }}
      </NuxtLink>
    </div>
    <div class="folio-projects">
      <NuxtLink
        v-for="project in featuredProjects"
        :key="project.slug"
        prefetch-on="interaction"
        :data-project="project.slug"
        :external="!project.caseStudy"
        :to="localePath(project.caseStudy || { path: '/build', hash: '#' + project.slug })"
        class="folio-project"
        @pointerenter="previewProject($event, project)"
        @pointerleave="previewing = null"
      >
        <div class="folio-project-art">
          <NuxtImg
            :src="project.portfolioCover"
            :sizes="project.mediaFit === 'contain' ? '200px' : '350px'"
            fit="inside"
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
          <span v-if="projectKinds[project.slug]">{{ t(projectKinds[project.slug]!) }}</span>
        </div>
        <p>{{ project.cardSummary || project.description }}</p>
      </NuxtLink>
    </div>
  </section>
</template>
