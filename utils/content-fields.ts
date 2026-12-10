/**
 * Columns that list pages and cards read. Leaving out `body` keeps each prerendered
 * payload small: an unselected archive query ships every article's full text to the browser.
 */
export const BLOG_LIST_FIELDS = ['id', 'title', 'description', 'path', 'meta'] as const

/** The fields the Learn index, filters and search read; `body` stays on the concept page. */
export const LEARN_LIST_FIELDS = [
  'path',
  'title',
  'fullName',
  'shortName',
  'description',
  'mentalModel',
  'date',
  'updated',
  'domain',
  'domainKey',
  'tags',
  'maturity',
  'published',
  'featured',
  'translationKey',
  'interaction',
  'socialImage',
  'socialImageAlt',
  'cardImage',
  'cardImageAlt',
  'neighbors',
  'sources',
] as const

/** Fields the notes archive reads through `toNoteCard` in utils/notes.ts. */
export const NOTE_LIST_FIELDS = [
  'path',
  'title',
  'description',
  'date',
  'summary',
  'hook',
  'image',
  'alt',
  'topics',
  'published',
  'featured',
  'number',
  'translationKey',
] as const

export type BlogCollection = 'en' | 'zh'

/** Blog collections are named after the locale they hold. */
export function blogCollectionFor(locale: string): BlogCollection {
  return locale === 'zh' ? 'zh' : 'en'
}
