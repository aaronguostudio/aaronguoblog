<script setup lang="ts">
import type { SignalEdition } from '~/data/signal/editions'

defineProps<{ edition: SignalEdition }>()
const { locale, t } = useI18n()
const language = computed(() => (locale.value === 'zh' ? 'zh' : 'en'))
</script>

<template>
  <section v-if="edition.signal" class="finding" aria-labelledby="issue-finding">
    <div class="finding-main">
      <p class="folio-meta">
        {{ t('signal.issueFinding') }} · <time :datetime="edition.date">{{ edition.date }}</time>
      </p>
      <h2 id="issue-finding" class="folio-section-title finding-claim">
        {{ edition.signal.claim[language] }}
      </h2>
      <div class="finding-body">
        <p
          v-for="(paragraph, index) in edition.signal.reasoning[language].split(/\n\s*\n/)"
          :key="index"
          class="folio-prose"
        >
          {{ paragraph }}
        </p>
      </div>
      <div class="finding-check">
        <h3 class="folio-meta">{{ t('signal.nextCheck') }}</h3>
        <p class="folio-prose">{{ edition.signal.nextCheck[language] }}</p>
      </div>
    </div>
    <aside class="finding-evidence">
      <h3 class="folio-meta">{{ t('signal.issueEvidence') }}</h3>
      <ul>
        <li v-for="item in edition.items" :key="item.id">
          <a class="sig-link" :href="item.evidence" target="_blank" rel="noopener noreferrer">
            {{ item.title[language] }} <span aria-hidden="true">↗</span>
          </a>
          <p>{{ item.note[language] }}</p>
        </li>
      </ul>
    </aside>
  </section>
</template>

<style scoped>
.finding {
  display: grid;
  gap: clamp(2rem, 5vw, 4.5rem);
  padding-block: clamp(2.25rem, 4.5vw, 3.8rem);
  border-top: 1px solid var(--sig-rule);
}

@media (min-width: 860px) {
  .finding {
    grid-template-columns: minmax(0, 1.32fr) minmax(0, 1fr);
    align-items: start;
  }
}

.finding-claim {
  margin-top: 0.65rem;
  font-size: clamp(1.65rem, 2.8vw, 2.45rem);
  line-height: 1.18;
  letter-spacing: -0.045em;
}

.finding-body {
  display: grid;
  gap: 1.05rem;
  margin-top: 1.35rem;
}

.finding-check {
  margin-top: 1.85rem;
  padding-left: 1.1rem;
  border-left: 2px solid var(--sig-rule);
}

.finding-check p {
  margin-top: 0.45rem;
  color: var(--sig-soft);
  font-size: 0.92rem;
  line-height: 1.68;
}

.finding-evidence ul {
  margin-top: 0.85rem;
  border-top: 1px solid var(--sig-rule);
}

.finding-evidence li {
  padding-block: 1rem;
  border-bottom: 1px solid var(--sig-rule);
}

.finding-evidence a {
  font-size: 0.95rem;
  font-weight: 560;
  line-height: 1.45;
}

.finding-evidence p {
  margin-top: 0.35rem;
  color: var(--sig-soft);
  font-size: 0.87rem;
  line-height: 1.62;
}
</style>
