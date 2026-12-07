<script setup lang="ts">
const { t, locale } = useI18n()
const localePath = useLocalePath()
const { data } = await useBuildProjects()
const featuredProjects = computed(() =>
  (data.value?.[locale.value === 'zh' ? 'zh' : 'en'] ?? []).filter(
    (project) => project.featured && project.portfolioCover,
  ),
)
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
      <NuxtLink class="folio-more" :to="localePath('/build')">
        {{ t('portfolio.allWork') }} <span aria-hidden="true">↗</span>
      </NuxtLink>
    </div>
    <div class="folio-projects">
      <NuxtLink
        v-for="project in featuredProjects"
        :key="project.slug"
        :data-project="project.slug"
        :external="!project.caseStudy"
        :to="localePath(project.caseStudy || { path: '/build', hash: '#' + project.slug })"
        class="folio-project"
      >
        <div class="folio-project-art">
          <img
            :src="project.portfolioCover"
            :alt="project.portfolioCoverAlt || ''"
            width="1120"
            height="700"
            decoding="async"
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
