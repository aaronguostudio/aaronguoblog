<script setup lang="ts">
import { motion, useReducedMotion } from 'motion-v'
import type { SignalThreadCard } from '~/utils/signal-threads'

const props = defineProps<{
  threads: SignalThreadCard[]
  openSlug: string
  heading: string
  description: string
  nowLabel: string
  emergingLabel: string
  watchLabel: string
  thesisLabel: string
  takeLabel: string
  questionLabel: string
  productAngleLabel: string
  supportingSignalsLabel: string
  deepReadSectionLabel: string
  deepReadQuestionLabel: string
  deepReadSynthesisLabel: string
  deepReadEvidenceLabel: string
  deepReadCaveatLabel: string
  deepReadReadAtLabel: string
  selectedSourceLabel: string
  deepReadLabel: string
  researchNoteLabel: string
  archivedSourceLabel: string
  relatedItemsLabel: string
  exploreRelatedLabel: string
  exploreAllLabel: string
  expandLabel: string
  collapseLabel: string
}>()

const emit = defineEmits<{
  'update:openSlug': [slug: string]
  exploreTopic: [topicSlug: string]
  exploreAll: []
}>()

const prefersReducedMotion = useReducedMotion()

const horizonMeta = computed(() => ({
  now: {
    label: props.nowLabel,
    icon: 'ph:pulse',
  },
  emerging: {
    label: props.emergingLabel,
    icon: 'ph:circles-three-plus',
  },
  watch: {
    label: props.watchLabel,
    icon: 'ph:eye',
  },
}))

function toggleThread(slug: string) {
  emit('update:openSlug', props.openSlug === slug ? '' : slug)
}
</script>

<template>
  <section v-if="threads.length > 0" id="signal-horizon" class="sig-threads">
    <div class="sig-section-head">
      <div>
        <h2 class="folio-section-title">{{ heading }}</h2>
        <p class="folio-deck">{{ description }}</p>
      </div>
      <button type="button" class="sig-link-quiet" @click="emit('exploreAll')">
        {{ exploreAllLabel }} <span aria-hidden="true">→</span>
      </button>
    </div>

    <div class="sig-list">
      <article v-for="thread in threads" :key="thread.slug">
        <button
          type="button"
          class="sig-accordion-trigger"
          :aria-expanded="openSlug === thread.slug"
          :aria-controls="`signal-thread-${thread.slug}`"
          :aria-label="`${openSlug === thread.slug ? collapseLabel : expandLabel}: ${thread.title}`"
          @click="toggleThread(thread.slug)"
        >
          <span class="folio-meta sig-horizon-tag sig-accordion-meta">
            <Icon
              :name="horizonMeta[thread.horizon].icon"
              class="sig-horizon-icon"
              aria-hidden="true"
            />
            <span>{{ horizonMeta[thread.horizon].label }}</span>
          </span>

          <span class="min-w-0">
            <span class="sig-row-title sig-thread-title">{{ thread.title }}</span>
            <span class="folio-meta sig-thread-count">
              {{ thread.relatedSignalCount }} {{ relatedItemsLabel }}
            </span>
          </span>

          <span class="signal-disclosure" aria-hidden="true">
            <Icon
              name="heroicons:chevron-down"
              class="h-4 w-4 transition-transform duration-200 motion-reduce:transition-none"
              :class="openSlug === thread.slug ? 'rotate-180' : ''"
            />
          </span>
        </button>

        <motion.div
          v-if="openSlug === thread.slug"
          :id="`signal-thread-${thread.slug}`"
          class="sig-accordion-panel"
          :initial="prefersReducedMotion ? false : { opacity: 0, y: -8 }"
          :animate="{ opacity: 1, y: 0 }"
          :transition="{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }"
        >
          <div class="sig-thread-grid">
            <div>
              <p class="folio-meta">{{ thesisLabel }}</p>
              <p class="folio-prose sig-thread-copy">{{ thread.thesis }}</p>
            </div>
            <div>
              <p class="folio-meta">{{ takeLabel }}</p>
              <p class="folio-prose sig-thread-copy">{{ thread.builderImplication }}</p>
            </div>
            <div>
              <p class="folio-meta">{{ questionLabel }}</p>
              <p class="sig-thread-muted">{{ thread.openQuestion }}</p>
            </div>
            <div>
              <p class="folio-meta">{{ productAngleLabel }}</p>
              <p class="sig-thread-muted">{{ thread.productHypothesis }}</p>
            </div>
          </div>

          <section v-if="thread.deepRead" class="sig-subblock">
            <div class="sig-subblock-head">
              <div>
                <p class="folio-meta">{{ deepReadSectionLabel }}</p>
                <h3 class="sig-subblock-title">{{ thread.deepRead.title }}</h3>
              </div>
              <span class="folio-meta">{{ deepReadReadAtLabel }} {{ thread.deepRead.readAt }}</span>
            </div>

            <div class="sig-thread-grid sig-deep-grid">
              <div>
                <p class="folio-meta">{{ deepReadQuestionLabel }}</p>
                <p class="sig-thread-muted">{{ thread.deepRead.question }}</p>
              </div>
              <div>
                <p class="folio-meta">{{ deepReadSynthesisLabel }}</p>
                <p class="sig-thread-muted">{{ thread.deepRead.synthesis }}</p>
              </div>
            </div>

            <div class="sig-deep-sources">
              <p class="folio-meta">{{ deepReadEvidenceLabel }}</p>
              <div class="sig-source-grid">
                <article v-for="source in thread.deepRead.sources" :key="source.url">
                  <a
                    class="sig-link sig-source-link"
                    :href="source.url"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {{ source.title }} <span aria-hidden="true">↗</span>
                  </a>
                  <p class="sig-source-note">{{ source.finding }}</p>
                </article>
              </div>
            </div>

            <div class="sig-caveat">
              <p class="folio-meta">{{ deepReadCaveatLabel }}</p>
              <p class="sig-source-note">{{ thread.deepRead.caveat }}</p>
            </div>
          </section>

          <div v-if="thread.matchedSignals.length > 0" class="sig-subblock">
            <p class="folio-meta">{{ supportingSignalsLabel }}</p>
            <ul class="sig-supporting-list">
              <li v-for="signal in thread.matchedSignals.slice(0, 2)" :key="signal.id">
                <div class="sig-supporting-line">
                  <a
                    class="sig-link sig-source-link"
                    :href="signal.url"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {{ signal.title }} <span aria-hidden="true">↗</span>
                  </a>
                  <span v-if="signal.readingStage" class="folio-meta">
                    ·
                    {{ signal.readingStage === 'deep-read' ? deepReadLabel : selectedSourceLabel }}
                  </span>
                  <span v-if="!signal.isAvailable" class="folio-meta">
                    · {{ archivedSourceLabel }}
                  </span>
                </div>
                <p v-if="signal.note" class="sig-supporting-note">
                  <span class="folio-meta">{{ researchNoteLabel }} — </span>{{ signal.note }}
                </p>
              </li>
            </ul>
          </div>

          <button
            type="button"
            class="sig-link sig-explore-btn"
            @click="emit('exploreTopic', thread.primaryTopicSlug)"
          >
            {{ exploreRelatedLabel }} <span aria-hidden="true">→</span>
          </button>
        </motion.div>
      </article>
    </div>
  </section>
</template>

<style scoped>
.sig-threads {
  padding-block: 1.25rem 2.25rem;
  scroll-margin-top: 4.5rem;
}

.sig-horizon-tag {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
}

.sig-horizon-icon {
  width: 0.95rem;
  height: 0.95rem;
  flex: none;
}

.sig-thread-title {
  margin-top: 0;
}

.sig-thread-count {
  display: block;
  margin-top: 0.2rem;
}

.sig-thread-grid {
  display: grid;
  gap: 1.25rem 2.5rem;
  padding-left: 1rem;
  border-left: 1px solid var(--sig-rule);
}

@media (min-width: 780px) {
  .sig-thread-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

.sig-thread-copy {
  margin-top: 0.4rem;
  font-size: 0.93rem;
  line-height: 1.66;
}

.sig-thread-muted {
  margin-top: 0.4rem;
  color: var(--sig-soft);
  font-size: 0.88rem;
  line-height: 1.65;
}

.sig-subblock {
  margin-top: 1.6rem;
  padding-top: 1.35rem;
  border-top: 1px solid var(--sig-rule);
}

.sig-subblock-head {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 0.4rem 1rem;
}

.sig-subblock-title {
  margin-top: 0.3rem;
  font-size: 1.12rem;
  font-weight: 570;
  letter-spacing: -0.025em;
  color: var(--sig-ink);
}

.sig-deep-grid {
  margin-top: 1.1rem;
}

.sig-deep-sources {
  margin-top: 1.35rem;
  padding-top: 1.1rem;
  border-top: 1px solid var(--sig-rule);
}

.sig-source-grid {
  display: grid;
  gap: 1.1rem 1.5rem;
  margin-top: 0.75rem;
}

@media (min-width: 780px) {
  .sig-source-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

.sig-source-grid article {
  padding-left: 0.85rem;
  border-left: 1px solid var(--sig-rule);
}

.sig-source-link {
  font-size: 0.88rem;
  font-weight: 550;
  line-height: 1.45;
}

.sig-source-note {
  margin-top: 0.3rem;
  color: var(--sig-soft);
  font-size: 0.82rem;
  line-height: 1.6;
}

.sig-caveat {
  margin-top: 1.25rem;
  padding-left: 0.9rem;
  border-left: 2px solid var(--sig-rule);
}

.sig-supporting-list {
  display: grid;
  gap: 0.95rem;
  margin-top: 0.75rem;
}

.sig-supporting-line {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0.25rem 0.5rem;
}

.sig-supporting-note {
  margin-top: 0.3rem;
  padding-left: 0.85rem;
  border-left: 1px solid var(--sig-rule);
  color: var(--sig-soft);
  font-size: 0.84rem;
  line-height: 1.6;
}

.sig-explore-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  margin-top: 1.4rem;
  font-size: 0.86rem;
  font-weight: 550;
}
</style>
