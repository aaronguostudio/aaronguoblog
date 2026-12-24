import { queryCollection } from '@nuxt/content/server'
import { useKV } from 'nitro/kv'
import { createError, type RequestEvent } from 'nuxt/server'
import { seoData } from '../../data'
import { toIsoDate } from '../../utils/date'
import { getLearnSlug } from '../../utils/learn'
import { getNoteSlug } from '../../utils/notes'
import { getRssPostUrl } from '../../utils/rss'

export type ContentIndexLanguage = 'en' | 'zh'
export type ContentIndexKind = 'article' | 'note' | 'lesson' | 'project' | 'signal'

export interface ContentIndexItem {
  kind: ContentIndexKind
  title: string
  description: string
  url: string
  date?: string
  tags?: string[]
}

export interface ContentIndex {
  version: 1
  language: ContentIndexLanguage
  items: ContentIndexItem[]
}

/** A raw collection row. Frontmatter sits on the row or under `meta`, depending on the schema. */
type Entry = Record<string, unknown>

export interface ContentIndexSources {
  articles?: Entry[]
  notes?: Entry[]
  lessons?: Entry[]
  projects?: Entry[]
  signals?: unknown[]
}

/** Server asset mount holding data/signal/editions/*.json; nuxt.config must provide it. */
export const SIGNAL_EDITIONS_STORAGE = 'assets:signal-editions'
const EDITION_KEY = /^\d{4}-\d{2}-\d{2}\.json$/

function field(entry: Entry, name: string): unknown {
  const meta = entry.meta as Entry | null | undefined
  return entry[name] ?? meta?.[name]
}

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

function tagList(value: unknown): string[] | undefined {
  if (!Array.isArray(value)) return undefined
  const tags = [...new Set(value.map(text).filter(Boolean))]
  return tags.length ? tags : undefined
}

/** Only an explicit `published: true` is public (SQLite may hand the boolean back as 1). */
function isPublic(entry: Entry): boolean {
  const published = field(entry, 'published')
  const draft = field(entry, 'draft')
  return (published === true || published === 1) && draft !== true && draft !== 1
}

export function toIndexDate(value: unknown): string | undefined {
  if (value instanceof Date)
    return Number.isFinite(value.getTime()) ? value.toISOString().slice(0, 10) : undefined
  return typeof value === 'string' ? toIsoDate(value)?.slice(0, 10) : undefined
}

function slugOf(value: unknown): string {
  const slug = text(value).split('/').filter(Boolean).at(-1) ?? ''
  return /^[\w.-]+$/.test(slug) ? slug : ''
}

function item(
  kind: ContentIndexKind,
  title: unknown,
  description: unknown,
  url: string,
  date?: unknown,
  tags?: unknown,
): ContentIndexItem | null {
  const cleanTitle = text(title)
  if (!cleanTitle) return null
  const entry: ContentIndexItem = { kind, title: cleanTitle, description: text(description), url }
  const cleanDate = toIndexDate(date)
  const cleanTags = tagList(tags)
  if (cleanDate) entry.date = cleanDate
  if (cleanTags) entry.tags = cleanTags
  return entry
}

function newestFirst(items: (ContentIndexItem | null)[]): ContentIndexItem[] {
  return items
    .filter((entry): entry is ContentIndexItem => entry !== null)
    .sort(
      (a, b) =>
        (b.date ?? '').localeCompare(a.date ?? '') || (a.url < b.url ? -1 : a.url > b.url ? 1 : 0),
    )
}

export function buildContentIndex(
  language: ContentIndexLanguage,
  sources: ContentIndexSources,
  site: string = seoData.mySite,
): ContentIndex {
  const base = site.replace(/\/+$/, '')
  const home = language === 'zh' ? `${base}/zh` : base
  const published = (entries: Entry[] = []) => entries.filter(isPublic)

  const articles = published(sources.articles).map((entry) => {
    const slug = slugOf(entry.path)
    if (!slug) return null
    const url = getRssPostUrl(text(entry.path), language, base)
    return item(
      'article',
      field(entry, 'title'),
      field(entry, 'description'),
      url,
      field(entry, 'date'),
      field(entry, 'tags'),
    )
  })

  const notes = published(sources.notes).map((entry) => {
    const slug = slugOf(getNoteSlug(text(entry.path)))
    if (!slug) return null
    return item(
      'note',
      field(entry, 'title') || field(entry, 'hook'),
      field(entry, 'description') || field(entry, 'summary'),
      `${home}/notes/${slug}`,
      field(entry, 'date'),
      field(entry, 'topics'),
    )
  })

  const lessons = published(sources.lessons).map((entry) => {
    const slug = slugOf(getLearnSlug(text(entry.path)))
    if (!slug) return null
    return item(
      'lesson',
      field(entry, 'title'),
      field(entry, 'description'),
      `${home}/learn/${slug}`,
      field(entry, 'date'),
      field(entry, 'tags'),
    )
  })

  // Same order as /build: featured first, then `order`. A project with its own page links there;
  // the others link to their card on /build, whose element id is the file slug.
  const projects = published(sources.projects)
    .map((entry) => {
      const slug = slugOf(entry.stem ?? entry.path)
      if (!slug) return null
      const page = text(field(entry, 'caseStudy'))
      const path = /^\/[\w./-]+$/.test(page) ? page : `/build#${slug}`
      const order = Number(field(entry, 'order') ?? Number.NaN)
      const built = item(
        'project',
        field(entry, 'title'),
        field(entry, 'description'),
        home + path,
        undefined,
        field(entry, 'tech'),
      )
      return (
        built && {
          built,
          slug,
          featured: Boolean(field(entry, 'featured')),
          order: Number.isFinite(order) ? order : Number.MAX_SAFE_INTEGER,
        }
      )
    })
    .filter((project) => project !== null)
    .sort(
      (a, b) =>
        Number(b.featured) - Number(a.featured) || a.order - b.order || (a.slug < b.slug ? -1 : 1),
    )
    .map((project) => project.built)

  const signals = (sources.signals ?? []).map((raw) => {
    const edition = (raw && typeof raw === 'object' ? raw : {}) as Entry
    const date = toIndexDate(edition.date)
    if (!date || date !== edition.date) return null
    const headline = edition.headline as Entry | undefined
    const intro = edition.intro as Entry | undefined
    return item(
      'signal',
      headline?.[language],
      intro?.[language],
      `${home}/signal/editions/${date}`,
      date,
    )
  })

  return {
    version: 1,
    language,
    items: [
      ...newestFirst(articles),
      ...newestFirst(notes),
      ...newestFirst(lessons),
      ...projects,
      ...newestFirst(signals),
    ],
  }
}

/** Reads every public entry at request (or prerender) time; nothing here reaches the client bundle. */
export async function loadContentIndex(
  event: RequestEvent,
  language: ContentIndexLanguage,
): Promise<ContentIndex> {
  const zh = language === 'zh'
  const editions = useKV(SIGNAL_EDITIONS_STORAGE)
  const editionKeys = (await editions.getKeys()).filter((key) => EDITION_KEY.test(key))
  if (!editionKeys.length) {
    throw createError({
      status: 500,
      statusText: `No Signal editions under ${SIGNAL_EDITIONS_STORAGE}; map data/signal/editions in nitro.serverAssets`,
    })
  }
  // `.all()` carries no LIMIT, so the catalog is never clipped to a page size.
  const [articles, notes, lessons, projects, signals] = await Promise.all([
    queryCollection(event, language).all(),
    queryCollection(event, zh ? 'notesZh' : 'notesEn').all(),
    queryCollection(event, zh ? 'learnZh' : 'learnEn').all(),
    queryCollection(event, zh ? 'projectsZh' : 'projectsEn').all(),
    Promise.all(editionKeys.map((key) => editions.getItem(key))),
  ])
  return buildContentIndex(language, {
    articles: articles as Entry[],
    notes: notes as Entry[],
    lessons: lessons as Entry[],
    projects: projects as Entry[],
    signals,
  })
}
