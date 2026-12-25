<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import type { BuildProject } from '~/composables/useBuildProjects'

const { t, te, locale } = useI18n()
const localePath = useLocalePath()
const outLabel = computed(() => `(${t('navigation.opensInNewTab')})`)
const NuxtLinkComponent = resolveComponent('NuxtLink')

const { data } = await useBuildProjects()
const projects = computed(() => {
  return data.value?.[locale.value === 'zh' ? 'zh' : 'en'] ?? []
})

// The first two projects get a full-width feature; the rest share a two-column grid.
const LEAD_COUNT = 2

// Platform, hosting and base-language tags repeat the kind line, so the tech line leaves them out.
const QUIET_TECH = new Set(['macos', 'ios', 'ipados', 'vercel', 'javascript'])

function messageKey(project: BuildProject) {
  return project.slug.replace(/-([a-z0-9])/g, (_, char: string) => char.toUpperCase())
}

function optionalMessage(group: string, project: BuildProject) {
  const key = `build.${group}.${messageKey(project)}`
  return te(key) ? t(key) : ''
}

function kindLabel(project: BuildProject) {
  return optionalMessage('kinds', project)
}

function stateLabel(project: BuildProject) {
  return optionalMessage('states', project)
}

function techLine(project: BuildProject) {
  const kind = kindLabel(project).toLowerCase()
  const tech = project.tech.filter((item) => {
    const name = item.toLowerCase()
    return !QUIET_TECH.has(name) && name !== kind
  })
  return tech.join(locale.value === 'zh' ? '、' : ', ')
}

function internalPath(project: BuildProject) {
  if (project.caseStudy) return localePath(project.caseStudy)
  if (project.blog) return localePath(project.blog.replace(/^\/zh(?=\/)/, ''))
  return ''
}

function hostLabel(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return url
  }
}

function demoLabel(project: BuildProject) {
  return optionalMessage('demoLabels', project) || hostLabel(project.demo || '')
}

function coverImage(project: BuildProject) {
  return project.portfolioCover || project.screenshots?.[0] || ''
}

function coverAlt(project: BuildProject) {
  if (project.portfolioCover) return project.portfolioCoverAlt || ''
  return project.imageAlt || `${project.name} ${t('build.projectVisual')}`
}

function coverFitClass(project: BuildProject) {
  if (project.mediaFit !== 'contain') return ''
  return project.mediaAspect === 'wide' ? 'build-cover-banner' : 'folio-project-cutout'
}

// A square cutout fills only the height of its frame.
function coverSizes(project: BuildProject) {
  return coverFitClass(project) === 'folio-project-cutout' ? '380px' : '427:90vw 768:600px'
}

function phoneShots(project: BuildProject) {
  return project.appStore && (project.screenshots?.length ?? 0) > 1
    ? (project.screenshots ?? []).slice(0, 3)
    : []
}

function imageLabel(project: BuildProject, index: number) {
  return project.screenshotLabels?.[index] || `${project.name} ${index + 1}`
}

const lightboxImage = ref<string | null>(null)
const lightboxProject = ref<string>('')
const previewCloseButton = ref<HTMLButtonElement | null>(null)
let previewTrigger: HTMLElement | null = null

function openLightbox(src: string, label: string) {
  previewTrigger = document.activeElement as HTMLElement | null
  lightboxImage.value = src
  lightboxProject.value = label
  nextTick(() => previewCloseButton.value?.focus())
}

function closeLightbox() {
  lightboxImage.value = null
  previewTrigger?.focus()
}

onKeyStroke('Escape', () => {
  if (lightboxImage.value) closeLightbox()
})

useSectionSeo(
  () => t('build.title'),
  () => t('build.description'),
  '/projects/vinci/cover-social.jpg',
)
</script>

<template>
  <div class="build-page">
    <main class="folio-page build-shell">
      <header class="folio-page-head build-intro">
        <h1 class="folio-title">{{ t('build.title') }}</h1>
        <p class="folio-deck">{{ t('build.subtitle') }}</p>
      </header>

      <p v-if="projects.length === 0" class="build-empty">
        {{ t('build.empty') }}
      </p>

      <div v-else class="build-project-list">
        <template v-for="(project, index) in projects" :key="project.slug">
          <h2
            v-if="index === LEAD_COUNT"
            id="build-more-title"
            class="folio-section-title build-more-title"
          >
            {{ t('build.moreProjects') }}
          </h2>
          <article
            :id="project.slug"
            class="build-project"
            :class="
              index < LEAD_COUNT
                ? {
                    'build-lead': true,
                    'build-project-dossier--copy-media': project.layout === 'copy-media',
                    'build-project-dossier--media-copy': project.layout === 'media-copy',
                  }
                : 'build-card'
            "
            :aria-labelledby="project.slug + '-name'"
          >
            <!-- Media: phone screenshots for App Store apps, one cover image otherwise. -->
            <div
              v-if="index < LEAD_COUNT && phoneShots(project).length"
              class="build-project-media build-phones"
              role="group"
              :aria-label="project.imageAlt || project.name"
            >
              <button
                v-for="(screenshot, shotIndex) in phoneShots(project)"
                :key="screenshot"
                type="button"
                class="build-phone"
                :aria-label="t('build.openPreview', { project: imageLabel(project, shotIndex) })"
                @click="openLightbox(screenshot, imageLabel(project, shotIndex))"
              >
                <NuxtImg
                  :src="screenshot"
                  densities="1x 2x"
                  fit="inside"
                  alt=""
                  width="150"
                  height="325"
                  loading="lazy"
                  decoding="async"
                />
              </button>
            </div>
            <component
              :is="internalPath(project) ? NuxtLinkComponent : 'div'"
              v-else-if="project.screenshots?.[0] || project.portfolioCover"
              :to="internalPath(project) || undefined"
              :tabindex="internalPath(project) ? -1 : undefined"
              :aria-hidden="internalPath(project) ? 'true' : undefined"
              class="build-project-media build-cover"
              :class="index < LEAD_COUNT ? 'build-cover--lead' : 'build-cover--card'"
            >
              <NuxtImg
                :src="coverImage(project)"
                :sizes="coverSizes(project)"
                fit="inside"
                :alt="internalPath(project) ? '' : coverAlt(project)"
                :class="coverFitClass(project)"
                width="1200"
                :height="index < LEAD_COUNT ? 800 : 750"
                :loading="index === 0 ? 'eager' : 'lazy'"
                :fetchpriority="index === 0 ? 'high' : undefined"
                decoding="async"
              />
            </component>

            <div class="build-project-copy">
              <NuxtImg
                v-if="index < LEAD_COUNT && project.logo"
                :src="project.logo"
                densities="1x 2x"
                alt=""
                class="build-icon"
                width="48"
                height="48"
              />
              <div class="build-name-row">
                <component
                  :is="index < LEAD_COUNT ? 'h2' : 'h3'"
                  :id="project.slug + '-name'"
                  class="build-name"
                >
                  <NuxtLink v-if="internalPath(project)" :to="internalPath(project)">{{
                    project.name
                  }}</NuxtLink>
                  <template v-else>{{ project.name }}</template>
                </component>
                <span v-if="index >= LEAD_COUNT && kindLabel(project)" class="build-meta">{{
                  kindLabel(project)
                }}</span>
              </div>
              <p v-if="index < LEAD_COUNT && kindLabel(project)" class="build-meta build-kind">
                <span class="build-kind-name">{{ kindLabel(project) }}</span>
                <span v-if="stateLabel(project)">{{ stateLabel(project) }}</span>
              </p>
              <p class="build-description">{{ project.description }}</p>
              <p v-if="techLine(project)" class="build-meta build-tech">{{ techLine(project) }}</p>

              <div
                v-if="index < LEAD_COUNT && project.caseStudy"
                class="build-actions build-actions--primary"
              >
                <NuxtLink :to="localePath(project.caseStudy)" class="folio-button">{{
                  t('build.readCaseStudy')
                }}</NuxtLink>
              </div>
              <div
                v-if="project.appStore || project.demo || project.github || project.release"
                class="build-actions"
              >
                <a
                  v-if="project.appStore"
                  :href="project.appStore"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="build-out"
                  data-rybbit-event="outbound_click"
                  data-rybbit-prop-location="build_app_store"
                  :data-rybbit-prop-project="project.name"
                  >App Store<MainExternalMark class="build-out-mark" :size="10" :label="outLabel"
                /></a>
                <a
                  v-if="project.demo"
                  :href="project.demo"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="build-out"
                  data-rybbit-event="outbound_click"
                  data-rybbit-prop-location="build"
                  :data-rybbit-prop-project="project.name"
                  >{{ demoLabel(project)
                  }}<MainExternalMark class="build-out-mark" :size="10" :label="outLabel"
                /></a>
                <a
                  v-if="project.github"
                  :href="project.github"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="build-out"
                  data-rybbit-event="outbound_click"
                  data-rybbit-prop-location="build_source"
                  :data-rybbit-prop-project="project.name"
                  >GitHub<MainExternalMark class="build-out-mark" :size="10" :label="outLabel"
                /></a>
                <a
                  v-if="project.release"
                  :href="project.release"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="build-out"
                  data-rybbit-event="outbound_click"
                  data-rybbit-prop-location="build_release"
                  :data-rybbit-prop-project="project.name"
                  >{{ t('build.viewRelease')
                  }}<MainExternalMark class="build-out-mark" :size="10" :label="outLabel"
                /></a>
              </div>
            </div>
          </article>
        </template>
      </div>
    </main>

    <Teleport to="body">
      <Transition name="build-fade">
        <div
          v-if="lightboxImage"
          role="dialog"
          aria-modal="true"
          :aria-label="lightboxProject"
          class="fixed inset-0 z-[100] flex cursor-pointer items-center justify-center bg-black/85 p-5 backdrop-blur-sm"
          @click="closeLightbox"
        >
          <button
            ref="previewCloseButton"
            class="build-lightbox-close"
            type="button"
            :aria-label="t('build.closePreview')"
            @click.stop="closeLightbox"
            @keydown.tab.prevent
          >
            <Icon name="heroicons:x-mark" class="h-5 w-5" />
          </button>
          <img
            :src="lightboxImage"
            :alt="lightboxProject"
            class="max-h-[88vh] max-w-[92vw] rounded-[10px] object-contain shadow-2xl"
            @click.stop
          />
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<style scoped>
.build-out-mark {
  flex: none;
  margin-left: 0.25rem;
}

.build-intro {
  border-bottom: 0;
  padding-bottom: 0;
}

.build-empty {
  margin-top: 3.5rem;
  padding-block: 4rem;
  border-block: 1px solid var(--folio-rule);
  color: var(--folio-soft);
  text-align: center;
}

/* One grid holds features and cards; features and the "More projects" heading span it. */
.build-project-list {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(25rem, 100%), 1fr));
  gap: 3rem 2.5rem;
  margin-top: 3.5rem;
}

.build-lead,
.build-more-title {
  grid-column: 1 / -1;
}

.build-project {
  min-width: 0;
  scroll-margin-top: 6rem;
}

.build-lead {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 2rem 2.5rem;
}

.build-lead + .build-lead,
.build-more-title {
  margin-top: 1.5rem;
  padding-top: 2.5rem;
  border-top: 1px solid var(--folio-rule);
}

.build-more-title {
  margin-bottom: -1.5rem;
}

.build-lead > .build-project-media {
  flex: 1 1 32.5rem;
  min-width: 0;
  max-width: 37.5rem;
}

.build-lead > .build-project-copy {
  flex: 1 1 22.5rem;
  min-width: 0;
}

.build-project-dossier--copy-media > .build-project-media {
  order: 2;
}

.build-cover {
  display: block;
  overflow: hidden;
  border-radius: var(--folio-radius-m);
  background: var(--folio-surface);
}

.build-cover--lead {
  aspect-ratio: 3 / 2;
}

.build-cover--card {
  aspect-ratio: 16 / 10;
}

.build-cover img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.build-cover img.folio-project-cutout {
  object-fit: contain;
}

.build-cover img.build-cover-banner {
  object-fit: contain;
  padding: 0.625rem;
  background: #fff;
  box-shadow: inset 0 0 0 1px var(--folio-rule);
  border-radius: inherit;
}

.build-cover:is(a) img {
  transition: transform 500ms ease;
}

.build-cover:is(a):hover img {
  transform: scale(1.015);
}

/* App Store screenshots stand in a quiet panel, cut off by its bottom edge. */
.build-phones {
  display: flex;
  justify-content: center;
  gap: 1rem;
  overflow: hidden;
  padding: 2rem 1.5rem 0;
  border-radius: var(--folio-radius-m);
  background: var(--folio-surface);
}

.build-phone {
  flex: 0 1 9.375rem;
  min-width: 0;
  border-radius: 0.875rem;
  cursor: zoom-in;
}

.build-phone img {
  display: block;
  width: 100%;
  height: auto;
  aspect-ratio: 150 / 325;
  border-radius: 0.875rem;
  object-fit: cover;
  object-position: top;
  box-shadow: 0 0 0 1px var(--folio-rule);
}

.build-phone:focus-visible {
  outline: 2px solid var(--folio-highlight);
  outline-offset: 3px;
}

.build-icon {
  display: block;
  width: 3rem;
  height: 3rem;
  margin-bottom: 1.25rem;
  border-radius: var(--folio-radius-m);
  object-fit: cover;
  background: var(--folio-surface);
}

.build-name {
  min-width: 0;
  color: var(--folio-ink);
  font-weight: 600;
}

.build-lead .build-name {
  font-size: var(--folio-fs-h2);
  line-height: 1.25;
  letter-spacing: var(--folio-track-h2);
}

.build-card .build-name {
  font-size: var(--folio-fs-card);
  line-height: 1.3;
  letter-spacing: var(--folio-track-card);
}

.build-name a {
  position: relative;
  color: inherit;
  text-decoration: none;
}

/* Stretch the name link's hit area to at least 44px without moving the text. */
.build-name a::after {
  content: '';
  position: absolute;
  inset: -0.5625rem 0;
}

.build-name a:hover {
  text-decoration: underline;
  text-decoration-thickness: 1px;
  text-underline-offset: 0.2em;
}

.build-name-row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 0.75rem;
}

.build-card .build-name-row {
  margin-top: 1rem;
}

.build-meta {
  color: var(--folio-soft);
  font-size: var(--folio-fs-meta);
  line-height: 1.5;
  letter-spacing: var(--folio-track-meta);
}

.build-name-row > .build-meta {
  flex: none;
}

.build-kind {
  display: flex;
  flex-wrap: wrap;
  gap: 0 0.875rem;
  margin-top: 0.25rem;
}

.build-kind-name {
  color: var(--folio-body);
}

.build-description {
  margin-top: 0.5rem;
  color: var(--folio-soft);
  font-size: var(--folio-fs-ui);
  line-height: 1.6;
}

.build-lead .build-description {
  margin-top: 1rem;
  color: var(--folio-body);
  font-size: var(--folio-fs-list);
}

.build-tech {
  margin-top: 0.625rem;
}

.build-lead .build-tech {
  margin-top: 0.75rem;
}

.build-actions {
  display: flex;
  flex-wrap: wrap;
  column-gap: 1.5rem;
  margin-top: 0.25rem;
}

.build-lead .build-actions {
  margin-top: 0.75rem;
}

.build-lead .build-actions--primary {
  margin-top: 1.5rem;
}

.build-out {
  display: inline-flex;
  align-items: center;
  min-height: 2.75rem;
  color: var(--folio-body);
  font-size: var(--folio-fs-ui);
  text-decoration: none;
}

.build-out:hover {
  color: var(--folio-ink);
  text-decoration: underline;
  text-decoration-thickness: 1px;
  text-underline-offset: 0.25em;
}

.build-out:focus-visible,
.build-name a:focus-visible {
  outline: 2px solid var(--folio-highlight);
  outline-offset: 2px;
  border-radius: var(--folio-radius-s);
}

:lang(zh) .build-name {
  line-height: 1.35;
  word-break: auto-phrase;
}

:lang(zh) .build-description {
  line-height: 1.9;
}

.build-lightbox-close {
  position: absolute;
  top: 1.25rem;
  right: 1.25rem;
  display: grid;
  place-items: center;
  width: 2.75rem;
  height: 2.75rem;
  border: 1px solid rgb(255 255 255 / 0.2);
  border-radius: var(--folio-radius-pill);
  background: rgb(0 0 0 / 0.3);
  color: #fff;
}

.build-lightbox-close:hover {
  background: rgb(255 255 255 / 0.15);
}

.build-lightbox-close:focus-visible {
  outline: 2px solid #fff;
  outline-offset: 2px;
}

@media (max-width: 640px) {
  .build-project-list {
    margin-top: 2.5rem;
    row-gap: 2.5rem;
  }

  .build-lead + .build-lead,
  .build-more-title {
    margin-top: 0.5rem;
    padding-top: 2rem;
  }

  .build-more-title {
    margin-bottom: -1rem;
  }

  .build-phones {
    gap: 0.625rem;
    padding: 1.5rem 1rem 0;
  }

  .build-phone,
  .build-phone img {
    border-radius: 0.625rem;
  }
}

.build-fade-enter-active,
.build-fade-leave-active {
  transition: opacity 0.2s ease;
}

.build-fade-enter-from,
.build-fade-leave-to {
  opacity: 0;
}

@media (prefers-reduced-motion: reduce) {
  .build-cover:is(a) img {
    transition: none;
  }

  .build-cover:is(a):hover img {
    transform: none;
  }
}
</style>
