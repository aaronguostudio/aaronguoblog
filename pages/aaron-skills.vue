<script setup lang="ts">
import { seoData } from '~/data'
import { serializeJsonLd } from '~/utils/article-schema'

definePageMeta({ name: 'build-aaron-skills', path: '/build/aaron-skills' })

const { t, locale } = useI18n()
const localePath = useLocalePath()
const { data } = await useBuildProjects()
const project = computed(() =>
  data.value?.[locale.value === 'zh' ? 'zh' : 'en'].find((item) => item.slug === 'aaron-skills'),
)
if (!project.value) throw createError({ status: 404, statusText: 'Project not found' })

const skills = {
  Shape: 'feature-blueprint',
  Build: 'build-delivery',
  Verify: 'verify-delivery',
  Capture: 'demo-capture',
  Film: 'walkthrough-video',
  Deliver: 'deliver-work',
  Share: 'paste-ready-update',
} as const

useSectionSeo(
  () => 'Aaron Skills',
  () => project.value?.seoDescription ?? '',
  project.value?.portfolioCover?.replace(/\.webp$/, '-social.jpg'),
)
useHead(() => ({
  script: [
    {
      key: 'aaron-skills-source',
      type: 'application/ld+json',
      textContent: serializeJsonLd({
        '@context': 'https://schema.org',
        '@type': 'SoftwareSourceCode',
        name: 'Aaron Skills',
        url: new URL(localePath('/build/aaron-skills'), seoData.mySite).href,
        codeRepository: project.value?.github,
        description: project.value?.seoDescription,
        inLanguage: locale.value,
        creator: { '@id': new URL('/about#person', seoData.mySite).href },
      }),
    },
  ],
}))
</script>

<template>
  <main v-if="project" class="folio-page skills-project">
    <NuxtLink class="folio-back" :to="localePath('/build')">
      <span aria-hidden="true">←</span> {{ t('portfolio.allWork') }}
    </NuxtLink>

    <header class="skills-intro">
      <div>
        <h1 class="folio-title">{{ project.name }}</h1>
        <p class="folio-deck">{{ project.description }}</p>
        <div class="skills-actions">
          <a :href="project.demo"
            >{{ t('skillsProject.website') }} <span aria-hidden="true">↗</span></a
          >
          <a :href="project.github">GitHub <span aria-hidden="true">↗</span></a>
        </div>
      </div>
      <NuxtImg
        class="skills-workshop folio-project-cutout"
        :src="project.portfolioCover"
        sizes="427:90vw 768:590px"
        :alt="project.portfolioCoverAlt"
        width="960"
        height="960"
        fetchpriority="high"
      />
    </header>

    <div class="skills-details">
      <section aria-labelledby="skills-list-title">
        <h2 id="skills-list-title" class="folio-section-title">{{ t('skillsProject.choose') }}</h2>
        <ul class="skills-list">
          <li v-for="(id, name) in skills" :key="id">
            <a :href="`${project.github}/blob/main/skills/${id}/SKILL.md`">
              <span class="skill-name"
                >{{ name }}<code>${{ id }}</code></span
              >
              <span class="skill-description">{{ t('skillsProject.skills.' + name) }}</span>
              <span class="skill-arrow" aria-hidden="true">↗</span>
            </a>
          </li>
        </ul>
      </section>

      <aside>
        <a class="skills-example" :href="project.demo + '#example-blog'">
          <NuxtImg
            src="/projects/aaron-skills/builder-notes.webp"
            sizes="370px"
            alt=""
            width="600"
            height="416"
            loading="lazy"
          />
          <h2>{{ t('skillsProject.example') }}</h2>
          <p>{{ t('skillsProject.exampleDescription') }}</p>
          <span class="skills-example-link"
            >{{ t('skillsProject.watch') }} <span aria-hidden="true">↗</span></span
          >
        </a>
      </aside>
    </div>
  </main>
</template>

<style scoped>
.skills-project {
  padding-block: clamp(1.65rem, 4vw, 3.25rem) clamp(3.5rem, 7vw, 6rem);
}
.skills-intro,
.skills-details {
  display: grid;
  gap: clamp(2rem, 5vw, 4.5rem);
}
.skills-intro {
  grid-template-columns: 1fr 0.88fr;
  align-items: center;
  padding-block: 1.4rem clamp(2.25rem, 4vw, 3.75rem);
  border-bottom: 1px solid var(--folio-rule);
}
.skills-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.65rem 1.6rem;
  margin-top: 1.4rem;
  font-size: 0.92rem;
}
.skills-actions a,
.skills-example-link {
  text-decoration: underline;
  text-decoration-color: var(--folio-soft);
  text-underline-offset: 0.24em;
}
.skills-workshop {
  width: 100%;
  height: auto;
  aspect-ratio: 1.55;
  border-radius: 0.6rem;
}
.skills-details {
  grid-template-columns: minmax(0, 1.65fr) minmax(0, 0.8fr);
  align-items: start;
  padding-top: clamp(2rem, 4vw, 3.25rem);
}
.skills-list {
  margin-top: 1.1rem;
}
.skills-list li {
  border-top: 1px solid var(--folio-rule);
}
.skills-list a {
  display: grid;
  grid-template-columns: minmax(8.25rem, 0.53fr) minmax(0, 1fr) auto;
  align-items: baseline;
  gap: 0.85rem;
  padding-block: 1rem;
}
.skill-name,
.skills-example h2 {
  font-size: 1.13rem;
  font-weight: 580;
  letter-spacing: -0.03em;
}
.skill-name code {
  display: block;
  margin-top: 0.15rem;
  color: var(--folio-soft);
  font-size: 0.71rem;
  font-weight: 400;
  letter-spacing: normal;
}
.skill-description,
.skills-example p {
  color: var(--folio-soft);
  font-size: 0.91rem;
  line-height: 1.6;
}
.skill-arrow {
  color: var(--folio-soft);
}
.skills-list a:hover .skill-name,
.skills-example:hover h2 {
  text-decoration: underline;
  text-underline-offset: 0.2em;
}
.skills-example {
  display: block;
}
.skills-example img {
  width: 100%;
  height: auto;
  margin-bottom: 0.85rem;
  border: 1px solid var(--folio-rule);
  border-radius: 0.45rem;
}
.skills-example p {
  margin-block: 0.3rem 0.75rem;
}
.skills-example-link {
  font-size: 0.86rem;
}
@media (max-width: 720px) {
  .skills-intro,
  .skills-details {
    grid-template-columns: 1fr;
  }
  .skills-intro {
    gap: 1.45rem;
  }
}
@media (max-width: 430px) {
  .skills-list a {
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 0.25rem 0.75rem;
  }
  .skill-description {
    grid-row: 2;
  }
  .skill-arrow {
    grid-column: 2;
    grid-row: 1;
  }
}
</style>
