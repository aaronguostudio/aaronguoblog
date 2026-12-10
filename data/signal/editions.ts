import seoDescriptions from './seo-descriptions.json'

type Copy = { en: string; zh: string }
export type SignalCollectionItem = {
  title: Copy
  url: string
  source: string
  topic: 'general' | 'coding-agents' | 'consumer-ai-apps' | 'personal-ai-systems'
}

export type SignalEdition = {
  date: string
  cover: 'editorial' | 'atlas' | 'aurora' | 'eclipse' | 'fieldnotes'
  headline: Copy
  intro: Copy
  signal?: { claim: Copy; reasoning: Copy; nextCheck: Copy }
  brief?: {
    youtubeId: string
    durationSeconds: number
    chapters: { start: number; sources: string[] }[]
  }
  items: { id: string; title: Copy; note: Copy; evidence: string; discovery: string }[]
  collection?: SignalCollectionItem[]
}

const snapshots = import.meta.glob<SignalEdition>('./editions/????-??-??.json', {
  eager: true,
  import: 'default',
})
export const signalEditions = Object.values(snapshots).sort((a, b) => b.date.localeCompare(a.date))

/**
 * Search and share description. Imported editions stay exactly as the importer writes them, so
 * longer hand-written descriptions live in seo-descriptions.json; the visible intro is the fallback.
 */
export function editionSeoDescription(edition: SignalEdition, language: keyof Copy) {
  const written: Record<string, Partial<Copy>> = seoDescriptions
  return written[edition.date]?.[language] || edition.intro[language]
}

export function coverImage(edition: SignalEdition) {
  const cover = edition.cover === 'editorial' ? edition.date : edition.cover
  return '/signal/covers/' + (cover === 'fieldnotes' ? 'plate' : cover) + '.webp'
}

export function coverSocialImage(edition: SignalEdition) {
  return coverImage(edition).replace(/\.webp$/, '-social.jpg')
}
