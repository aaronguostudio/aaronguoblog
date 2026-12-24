/**
 * The Writing archive: essays and notes in one list, by date, grouped by year.
 * Also the dates, excerpts and reading time the list and the essay page show.
 */
import { sortBlogPosts } from './blog-order'
import { toIsoDate } from './date'
import { smartQuotes } from './markdown/smart-quotes'

export type WritingKind = 'essay' | 'note'
export type WritingType = 'all' | 'essays' | 'notes'

export interface WritingEntry {
  kind: WritingKind
  /** Locale-free page path, e.g. /blogs/slug or /notes/slug; pass it through localePath. */
  path: string
  title: string
  excerpt: string
  /** YYYY-MM-DD, or '' when the source has no usable date. */
  date: string
  categories: string[]
  image?: string
  /** Extra words for search: tags for essays, topics and the hook for notes. */
  keywords: string[]
  sourceId: string
}

export interface WritingEssayInput {
  sourceId: string
  path: string
  title: string
  description: string
  date: string
  categories: string[]
  image?: string
  tags?: string[]
}

export interface WritingNoteInput {
  path: string
  title: string
  description: string
  summary?: string
  hook?: string
  date: string
  image?: string
  topics?: string[]
}

/** The first sentence, whole: "One. Two." -> "One." A decimal such as 4.1 does not end it. */
export function firstSentence(text: string | null | undefined): string {
  const value = (text || '').trim()
  const match = /^[\s\S]+?(?:[.!?](?=\s|$)|[。！？])/.exec(value)
  return match ? match[0].trim() : value
}

/** Essays and notes, newest first; notes slot in by date, essays keep their publication order. */
export function buildWritingEntries(
  essays: WritingEssayInput[],
  notes: WritingNoteInput[],
): WritingEntry[] {
  const essayEntries: WritingEntry[] = sortBlogPosts(essays).map((essay) => ({
    kind: 'essay',
    path: essay.path,
    title: smartQuotes(essay.title),
    excerpt: smartQuotes(firstSentence(essay.description)),
    date: toIsoDate(essay.date)?.slice(0, 10) || '',
    categories: essay.categories,
    image: essay.image || undefined,
    keywords: essay.tags || [],
    sourceId: essay.sourceId,
  }))
  const noteEntries: WritingEntry[] = notes.map((note) => ({
    kind: 'note',
    path: note.path,
    title: smartQuotes(note.title),
    excerpt: smartQuotes(firstSentence(note.description || note.summary || note.hook)),
    date: toIsoDate(note.date)?.slice(0, 10) || '',
    categories: [],
    image: note.image || undefined,
    keywords: [...(note.topics || []), note.hook || '', note.summary || ''].filter(Boolean),
    sourceId: note.path,
  }))

  // A stable merge: on the same day an essay stays ahead of a note.
  const merged: WritingEntry[] = []
  let e = 0
  let n = 0
  const sortedNotes = [...noteEntries].sort((a, b) => b.date.localeCompare(a.date))
  while (e < essayEntries.length || n < sortedNotes.length) {
    const essay = essayEntries[e]
    const note = sortedNotes[n]
    if (!note || (essay && essay.date >= note.date)) {
      merged.push(essay)
      e++
    } else {
      merged.push(note)
      n++
    }
  }
  return merged
}

export function matchesType(entry: WritingEntry, type: WritingType): boolean {
  return type === 'all' || (type === 'essays' ? entry.kind === 'essay' : entry.kind === 'note')
}

export function parseWritingType(value: unknown): WritingType {
  return value === 'essays' || value === 'notes' ? value : 'all'
}

export interface WritingYear {
  year: string
  entries: WritingEntry[]
  essays: number
  notes: number
}

export function groupByYear(entries: WritingEntry[]): WritingYear[] {
  const years: WritingYear[] = []
  for (const entry of entries) {
    const year = entry.date.slice(0, 4) || '—'
    let group = years.find((item) => item.year === year)
    if (!group) {
      group = { year, entries: [], essays: 0, notes: 0 }
      years.push(group)
    }
    group.entries.push(entry)
    if (entry.kind === 'essay') group.essays++
    else group.notes++
  }
  return years
}

/** "37 essays and 5 notes", "1 essay"; Chinese "37 篇文章，5 篇手记". */
export function yearSummary(essays: number, notes: number, locale: string): string {
  if (locale === 'zh') {
    return [essays ? `${essays} 篇文章` : '', notes ? `${notes} 篇手记` : '']
      .filter(Boolean)
      .join('，')
  }
  const parts = [
    essays ? `${essays} ${essays === 1 ? 'essay' : 'essays'}` : '',
    notes ? `${notes} ${notes === 1 ? 'note' : 'notes'}` : '',
  ].filter(Boolean)
  return parts.join(' and ')
}

function dateParts(iso: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso)
  return match ? { year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) } : null
}

const MONTHS_SHORT = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')
const MONTHS_LONG = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]

/** List dates: "Dec 9" / "12月9日". The year is the group heading. */
export function writingListDate(value: string, locale: string): string {
  const parts = dateParts(toIsoDate(value) || '')
  if (!parts) return ''
  return locale === 'zh'
    ? `${parts.month}月${parts.day}日`
    : `${MONTHS_SHORT[parts.month - 1]} ${parts.day}`
}

/** Dates in lists that span years: "Dec 2026" / "2026.12". */
export function writingMonthYear(value: string, locale: string): string {
  const parts = dateParts(toIsoDate(value) || '')
  if (!parts) return ''
  return locale === 'zh'
    ? `${parts.year}.${String(parts.month).padStart(2, '0')}`
    : `${MONTHS_SHORT[parts.month - 1]} ${parts.year}`
}

/** Essay dates: "December 9, 2026" / "2026年12月9日". */
export function essayDate(value: string, locale: string): string {
  const parts = dateParts(toIsoDate(value) || '')
  if (!parts) return ''
  return locale === 'zh'
    ? `${parts.year}年${parts.month}月${parts.day}日`
    : `${MONTHS_LONG[parts.month - 1]} ${parts.day}, ${parts.year}`
}

const CJK = /[㐀-䶿一-鿿豈-﫿]/g

/** Minutes to read: 400 Chinese characters and 238 English words a minute, at least one. */
export function readingMinutes(text: string): number {
  const characters = text.match(CJK)?.length || 0
  const words = text.replace(CJK, ' ').match(/[A-Za-z0-9][\w'’.-]*/g)?.length || 0
  return Math.max(1, Math.round(characters / 400 + words / 238))
}

type MinimarkNode = string | [string, Record<string, unknown>, ...MinimarkNode[]]

/** The readable text of a parsed essay body (minimark or hast), without code blocks. */
export function bodyText(body: unknown): string {
  const parts: string[] = []
  const walk = (node: unknown) => {
    if (typeof node === 'string') {
      parts.push(node)
      return
    }
    if (Array.isArray(node)) {
      const [tag, , ...children] = node as MinimarkNode[]
      if (tag === 'pre' || tag === 'style' || tag === 'script') return
      children.forEach(walk)
      return
    }
    if (node && typeof node === 'object') {
      const item = node as { type?: string; value?: unknown; tag?: string; children?: unknown[] }
      if (item.type === 'text' && typeof item.value === 'string') parts.push(item.value)
      else if (item.tag === 'pre') return
      else if (Array.isArray(item.value)) item.value.forEach(walk)
      else if (Array.isArray(item.children)) item.children.forEach(walk)
    }
  }
  walk(body)
  return parts.join(' ')
}

// A phrase never starts with closing punctuation or one of these particles, and never ends
// with opening punctuation: "上的" stays together, "Qwen4，" keeps its comma. BudouX does this
// with a trained model; the built-in segmenter plus these rules needs no extra download.
const NO_BREAK_BEFORE = /^(?:[\s，。！？、：；）》」』”’,.!?:;)\]]|[的了着过们吗呢吧啊地得之])/u
const NO_BREAK_AFTER = /[（《「『“‘([]$/u

/**
 * Splits a Chinese title into phrases a line may break between (rendered with <wbr> and
 * `word-break: keep-all`), so "模型" is never split across lines. Uses the platform's word
 * segmenter; where there is none, or for other languages, the title stays whole.
 */
export function chinesePhrases(text: string): string[] {
  const Segmenter = (Intl as { Segmenter?: typeof Intl.Segmenter }).Segmenter
  if (!text || !Segmenter || !/[㐀-鿿]/.test(text)) return [text]
  const phrases: string[] = []
  for (const { segment } of new Segmenter('zh', { granularity: 'word' }).segment(text)) {
    const last = phrases.length - 1
    const glue =
      NO_BREAK_BEFORE.test(segment) ||
      NO_BREAK_AFTER.test(phrases[last] ?? '') ||
      // A lone character ("机", "远") joins the word before it rather than standing alone.
      (/^[\u3400-\u9fff]$/u.test(segment) && /[\u3400-\u9fff]$/u.test(phrases[last] ?? ''))
    if (last >= 0 && glue) {
      phrases[last] += segment
    } else {
      phrases.push(segment)
    }
  }
  return phrases
}
