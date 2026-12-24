<script lang="ts" setup>
import { useI18n } from 'vue-i18n'

const { t } = useI18n()
const sampleIssueUrl =
  'https://shipwithai.beehiiv.com/p/his-ai-ships-100-features-a-day-his-players-asked-him-to-slow-down'
const readers = [
  { name: 'Feedly', url: 'https://feedly.com', platforms: 'webMobile' },
  { name: 'Inoreader', url: 'https://www.inoreader.com', platforms: 'webMobile' },
  { name: 'NetNewsWire', url: 'https://netnewswire.com', platforms: 'macIos' },
  { name: 'Reeder', url: 'https://reederapp.com', platforms: 'macIos' },
]

useSectionSeo(() => t('subscribe.title'), () => t('subscribe.seoDescription'))

</script>

<template>
  <main class="folio-page subscription">
    <header class="folio-page-head">
      <h1 class="folio-title">{{ t('subscribe.title') }}</h1>
      <p class="folio-deck">{{ t('subscribe.description') }}</p>
    </header>
    <div class="subscription-columns">
      <div id="subscribe">
        <NewsletterSignup location="inline" />
        <p class="sample-issue">
          {{ t('subscribe.sampleLabel') }}
          <a
            :href="sampleIssueUrl"
            target="_blank"
            rel="noopener noreferrer"
            lang="en"
            data-rybbit-event="outbound_click"
            data-rybbit-prop-location="subscribe_sample_issue"
            >{{ t('subscribe.sampleTitle') }}</a
          >
        </p>
        <NewsletterRss />
      </div>
      <dl>
        <div v-for="item in ['playbooks', 'lessons', 'tools']" :key="item">
          <dt>{{ t('subscribe.' + item) }}</dt>
          <dd>{{ t('subscribe.' + item + 'Desc') }}</dd>
        </div>
      </dl>
    </div>
    <section class="subscription-info">
      <h2 class="folio-section-title">{{ t('subscribe.whatIsRss') }}</h2>
      <div>
        <p>{{ t('subscribe.rssExplanation') }}</p>
        <ul>
          <li v-for="number in 4" :key="number">{{ t('subscribe.rssBenefit' + number) }}</li>
        </ul>
      </div>
    </section>
    <section class="subscription-info">
      <h2 class="folio-section-title">{{ t('subscribe.popularReaders') }}</h2>
      <div class="reader-list">
        <a
          v-for="reader in readers"
          :key="reader.name"
          :href="reader.url"
          target="_blank"
          rel="noopener noreferrer"
          ><strong>{{ reader.name }}</strong>
          <span>{{ t('subscribe.' + reader.platforms) }} ↗</span></a
        >
      </div>
    </section>
  </main>
</template>
<style scoped>
.subscription-columns,
.subscription-info {
  display: grid;
  grid-template-columns: 1.25fr 0.75fr;
  gap: clamp(2rem, 7vw, 7rem);
  padding-block: clamp(2.2rem, 4.5vw, 4rem);
}
.sample-issue {
  margin-top: 1rem;
  color: var(--folio-soft);
  font-size: 0.95rem;
  line-height: 1.65;
}
.sample-issue a {
  color: var(--folio-ink);
  text-decoration: underline;
  text-underline-offset: 0.2em;
}
.sample-issue a:hover {
  color: var(--folio-highlight);
}
.subscription dl > div + div {
  margin-top: 1.2rem;
}
.subscription dt,
.reader-list strong {
  font-weight: 600;
}
.subscription dd,
.subscription-info p,
.subscription-info ul,
.reader-list span {
  color: var(--folio-soft);
  line-height: 1.65;
  font-size: 0.95rem;
}
.subscription dd {
  margin-top: 0.25rem;
}
.subscription-info {
  grid-template-columns: 0.75fr 1.25fr;
  border-top: 1px solid var(--folio-rule);
}
.subscription-info ul {
  list-style: disc;
  padding-left: 1.2rem;
  margin-top: 1rem;
}
.reader-list a {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  border-bottom: 1px solid var(--folio-rule);
  padding: 0.7rem 0;
}
.reader-list a:first-child {
  padding-top: 0;
}
.reader-list a:hover {
  color: var(--folio-highlight);
}
@media (max-width: 740px) {
  .subscription-columns,
  .subscription-info {
    grid-template-columns: 1fr;
    gap: 1.5rem;
  }
}
</style>
