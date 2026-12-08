<script setup lang="ts">
import { motion, useReducedMotion } from 'motion-v'
import type { SignalBriefCard } from '~/utils/signal-briefs'

defineProps<{
  briefs: SignalBriefCard[]
  heading: string
  description: string
  latestLabel: string
  weeklyBriefLabel: string
  signalsDistilledLabel: string
  openLabel: string
  closeLabel: string
}>()

const openSlug = ref('')
const prefersReducedMotion = useReducedMotion()

function toggleBrief(slug: string) {
  openSlug.value = openSlug.value === slug ? '' : slug
}
</script>

<template>
  <section v-if="briefs.length > 0" class="sig-section">
    <div class="sig-section-head">
      <div>
        <h2 class="folio-section-title">{{ heading }}</h2>
        <p class="folio-deck">{{ description }}</p>
      </div>
    </div>

    <div class="sig-list">
      <article v-for="brief in briefs" :key="brief.slug">
        <button
          type="button"
          class="sig-accordion-trigger"
          :aria-expanded="openSlug === brief.slug"
          :aria-controls="`signal-brief-${brief.slug}`"
          :aria-label="`${openSlug === brief.slug ? closeLabel : openLabel}: ${brief.title}`"
          @click="toggleBrief(brief.slug)"
        >
          <span class="folio-meta sig-accordion-meta">{{ brief.periodLabel }}</span>

          <span class="min-w-0">
            <span class="sig-row-title sig-brief-title">{{ brief.title }}</span>
            <span class="folio-meta sig-brief-meta">
              {{ latestLabel }} · {{ weeklyBriefLabel }} · {{ brief.signalCount }}
              {{ signalsDistilledLabel }} · {{ brief.readTime }}
            </span>
          </span>

          <span class="signal-disclosure" aria-hidden="true">
            <Icon
              name="heroicons:chevron-down"
              class="h-4 w-4 transition-transform duration-200 motion-reduce:transition-none"
              :class="openSlug === brief.slug ? 'rotate-180' : ''"
            />
          </span>
        </button>

        <motion.div
          v-if="openSlug === brief.slug"
          :id="`signal-brief-${brief.slug}`"
          class="sig-accordion-panel"
          :initial="prefersReducedMotion ? false : { opacity: 0, y: -8 }"
          :animate="{ opacity: 1, y: 0 }"
          :transition="{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }"
        >
          <p class="folio-prose sig-brief-lead">{{ brief.description }}</p>

          <div class="sig-brief-sections">
            <section
              v-for="section in brief.sections"
              :key="section.heading"
              class="sig-brief-part"
            >
              <h3>{{ section.heading }}</h3>
              <p v-for="paragraph in section.body" :key="paragraph" class="sig-brief-copy">
                {{ paragraph }}
              </p>
              <ul v-if="section.bullets.length > 0" class="sig-brief-bullets">
                <li v-for="bullet in section.bullets" :key="bullet">{{ bullet }}</li>
              </ul>
            </section>
          </div>
        </motion.div>
      </article>
    </div>
  </section>
</template>

<style scoped>
.sig-brief-title {
  margin-top: 0;
}

.sig-brief-meta {
  display: block;
  margin-top: 0.25rem;
}

.sig-brief-lead {
  color: var(--sig-soft);
}

.sig-brief-sections {
  display: grid;
  gap: 1.5rem 2.5rem;
  margin-top: 1.5rem;
}

@media (min-width: 780px) {
  .sig-brief-sections {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

.sig-brief-part {
  padding-left: 1rem;
  border-left: 1px solid var(--sig-rule);
}

.sig-brief-part h3 {
  font-size: 0.96rem;
  font-weight: 580;
  color: var(--sig-ink);
}

.sig-brief-copy {
  margin-top: 0.55rem;
  color: var(--sig-soft);
  font-size: 0.88rem;
  line-height: 1.66;
}

.sig-brief-bullets {
  margin-top: 0.75rem;
  padding-left: 1.1rem;
  list-style: disc;
  display: grid;
  gap: 0.35rem;
  color: var(--sig-soft);
  font-size: 0.86rem;
  line-height: 1.6;
}
</style>
