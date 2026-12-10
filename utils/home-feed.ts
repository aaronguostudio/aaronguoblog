/**
 * Data shaping for the homepage lists: Writing mixes essays and notes by date, and the
 * Videos column splits a YouTube title such as "Getaway | Short Film" into title and series.
 */

export type HomeWritingKind = 'essay' | 'note'

export interface HomeWritingItem {
  kind: HomeWritingKind
  path: string
  title: string
  description: string
  /** YYYY-MM-DD */
  date: string
  image?: string
}

/**
 * Newest first. Essays arrive already ordered (same-day posts by file number) and notes by date;
 * a stable sort keeps those orders, and an essay comes before a note published the same day.
 */
export function mergeWriting(
  essays: HomeWritingItem[],
  notes: HomeWritingItem[],
  limit = Infinity,
): HomeWritingItem[] {
  return [...essays, ...notes]
    .map((item, index) => ({ item, index }))
    .sort((a, b) => b.item.date.localeCompare(a.item.date) || a.index - b.index)
    .slice(0, limit)
    .map(({ item }) => item)
}

const isoDay = /^(\d{4})-(\d{2})-(\d{2})/

/** "Dec 9" or "12月9日"; the year is added only when it differs from `year`. */
export function formatListDate(date: string, locale: string, year?: number): string {
  const match = isoDay.exec(date)
  if (!match) return date
  const [y, m, d] = [Number(match[1]), Number(match[2]), Number(match[3])]
  const withYear = year !== undefined && y !== year
  if (locale.startsWith('zh')) return (withYear ? `${y}年` : '') + `${m}月${d}日`
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    ...(withYear ? { year: 'numeric' } : {}),
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(y, m - 1, d)))
}

/** The calendar day a YouTube upload went live for the channel's audience (Edmonton). */
export function videoDay(publishedAt: string): string {
  return new Intl.DateTimeFormat('en-CA', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone: 'America/Edmonton',
  }).format(new Date(publishedAt))
}

export interface SplitVideoTitle {
  title: string
  /** The part after the last " | ", without a trailing date: "The AI Brief", "Short Film". */
  series?: string
}

const trailingDate = /,\s*(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+\d{1,2}$/i
// "Both Hands / 双手 — …": the English page drops the Chinese alternate title.
const chineseAlternate = /\s+\/\s+[㐀-鿿豈-﫿][^—–|]*?(?=\s+[—–]|$)/u

/** The Chinese title from data/video-titles-zh.json when the page is Chinese and one exists. */
export function localVideoTitle(
  raw: string,
  locale: string,
  zhTitle?: string,
): SplitVideoTitle {
  const split = splitVideoTitle(raw, locale)
  return locale.startsWith('zh') && zhTitle ? { ...split, title: zhTitle } : split
}

export function splitVideoTitle(raw: string, locale: string): SplitVideoTitle {
  const bar = raw.lastIndexOf(' | ')
  let title = (bar === -1 ? raw : raw.slice(0, bar)).trim()
  const series = bar === -1 ? undefined : raw.slice(bar + 3).replace(trailingDate, '').trim()
  if (!locale.startsWith('zh')) title = title.replace(chineseAlternate, '')
  return { title, series: series || undefined }
}
