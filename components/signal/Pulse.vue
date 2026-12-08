<script setup lang="ts">
import { motion, useReducedMotion } from 'motion-v'
import type { RadarLanguage } from '~/composables/useStaticRadarSnapshot'

type SignalPulseCard = {
  id: string
  url: string
  title: string
  lang?: RadarLanguage
  languageLabel: string
  image?: string
  source: string
  topic_slug?: string
  summary: string
  sourceLabel: string
  sourceIcon: string
  publishedLabel: string
}

defineProps<{
  open: boolean
  pulseText: string | null
  pulseDate: string | null
  heading: string
  description: string
  machineLabel: string
  evidenceLabel: string
  closeLabel: string
  fullEvidenceLabel: string
  pulseCards: SignalPulseCard[]
}>()

const emit = defineEmits<{
  close: []
  signalClick: [item: SignalPulseCard]
  openWorkbench: []
}>()

const prefersReducedMotion = useReducedMotion()
</script>

<template>
  <motion.section
    v-if="open"
    id="signal-evidence"
    class="sig-pulse"
    :initial="prefersReducedMotion ? false : { opacity: 0, y: 12 }"
    :animate="{ opacity: 1, y: 0 }"
    :transition="{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }"
  >
    <div class="sig-section-head">
      <div>
        <p class="folio-meta">{{ evidenceLabel }}</p>
        <h2 class="folio-section-title sig-pulse-heading">{{ heading }}</h2>
        <p class="folio-deck">{{ description }}</p>
      </div>
      <button type="button" class="sig-link-quiet" @click="emit('close')">
        {{ closeLabel }}
        <Icon name="heroicons:x-mark" class="h-4 w-4" aria-hidden="true" />
      </button>
    </div>

    <div class="sig-pulse-grid">
      <aside class="sig-pulse-aside">
        <div class="folio-meta">
          <span>{{ machineLabel }}</span>
          <template v-if="pulseDate"> · {{ pulseDate }}</template>
        </div>
        <p class="folio-prose sig-pulse-text">{{ pulseText }}</p>
        <button type="button" class="sig-link sig-pulse-jump" @click="emit('openWorkbench')">
          {{ fullEvidenceLabel }} <span aria-hidden="true">→</span>
        </button>
      </aside>

      <div class="sig-list">
        <a
          v-for="item in pulseCards"
          :key="item.id"
          :href="item.url"
          target="_blank"
          rel="noopener noreferrer"
          class="sig-row"
          @click="emit('signalClick', item)"
        >
          <span class="min-w-0">
            <span class="folio-meta sig-pulse-meta">
              <Icon :name="item.sourceIcon" class="sig-source-icon" aria-hidden="true" />
              <span>{{ item.sourceLabel }}</span>
              <span aria-hidden="true">·</span>
              <span>{{ item.publishedLabel }}</span>
            </span>
            <span class="sig-row-title">
              {{ item.title }}
              <span v-if="item.languageLabel" class="sig-lang-code">{{ item.languageLabel }}</span>
            </span>
            <span v-if="item.summary" class="sig-row-summary">{{ item.summary }}</span>
          </span>
          <SignalEvidenceThumbnail :image="item.image" />
        </a>
      </div>
    </div>
  </motion.section>
</template>

<style scoped>
.sig-pulse {
  padding-block: 1.4rem 2.4rem;
  scroll-margin-top: 4.5rem;
}

.sig-pulse-heading {
  margin-top: 0.35rem;
}

.sig-pulse-grid {
  display: grid;
  gap: 1.75rem 2.75rem;
}

@media (min-width: 900px) {
  .sig-pulse-grid {
    grid-template-columns: minmax(15rem, 0.38fr) minmax(0, 1fr);
    align-items: start;
  }
}

.sig-pulse-aside {
  padding-left: 1rem;
  border-left: 2px solid var(--sig-rule);
}

.sig-pulse-text {
  margin-top: 0.65rem;
  color: var(--sig-soft);
  font-size: 0.92rem;
  line-height: 1.65;
}

.sig-pulse-jump {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  margin-top: 1.1rem;
  font-size: 0.86rem;
  font-weight: 550;
}

.sig-pulse-meta {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.38rem;
}

.sig-source-icon {
  width: 0.85rem;
  height: 0.85rem;
  flex: none;
}
</style>
