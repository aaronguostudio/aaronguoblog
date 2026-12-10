import { describe, expect, it } from 'vitest'
import rehypeFolioProse, { keepUnits } from '../utils/markdown/folio-prose'
import { smartQuotes } from '../utils/markdown/smart-quotes'
import {
  buildWritingEntries,
  chinesePhrases,
  essayDate,
  firstSentence,
  groupByYear,
  matchesType,
  parseWritingType,
  readingMinutes,
  writingListDate,
  yearSummary,
} from '../utils/writing'

const essay = (slug: string, date: string, title = slug) => ({
  sourceId: slug,
  path: `/blogs/${slug}`,
  title,
  description: 'First sentence. Second sentence.',
  date,
  categories: ['ai-native-systems'],
})
const note = (slug: string, date: string) => ({
  path: `/notes/${slug}`,
  title: slug,
  description: 'A note.',
  date,
})

describe('Writing archive', () => {
  it('merges notes into the essay list by date, an essay first on the same day', () => {
    const entries = buildWritingEntries(
      [essay('new', '2026-12-09'), essay('old', '2025-11-01')],
      [note('same-day', '2026-12-09'), note('middle', '2026-03-02')],
    )
    expect(entries.map((entry) => `${entry.kind}:${entry.path}`)).toEqual([
      'essay:/blogs/new',
      'note:/notes/same-day',
      'note:/notes/middle',
      'essay:/blogs/old',
    ])
    expect(entries[0].excerpt).toBe('First sentence.')

    const years = groupByYear(entries)
    expect(years.map((year) => [year.year, year.essays, year.notes])).toEqual([
      ['2026', 1, 2],
      ['2025', 1, 0],
    ])
    expect(entries.filter((entry) => matchesType(entry, 'notes'))).toHaveLength(2)
  })

  it('gives titles typographic quotes', () => {
    const [entry] = buildWritingEntries([essay('q', '2026-01-01', "AI's Work")], [])
    expect(entry.title).toBe('AI’s Work')
  })

  it('reads only known types from the URL', () => {
    expect(parseWritingType('notes')).toBe('notes')
    expect(parseWritingType('essays')).toBe('essays')
    expect(parseWritingType('anything')).toBe('all')
    expect(parseWritingType(undefined)).toBe('all')
  })

  it('writes year summaries and dates without middots or monospace-style numbers', () => {
    expect(yearSummary(37, 5, 'en')).toBe('37 essays and 5 notes')
    expect(yearSummary(1, 0, 'en')).toBe('1 essay')
    expect(yearSummary(37, 5, 'zh')).toBe('37 篇文章，5 篇手记')
    expect(writingListDate('2026-12-09', 'en')).toBe('Dec 9')
    expect(writingListDate('2026-12-09', 'zh')).toBe('12月9日')
    expect(essayDate('2026-12-09', 'en')).toBe('December 9, 2026')
    expect(essayDate('2026-12-09', 'zh')).toBe('2026年12月9日')
  })

  it('keeps a decimal inside the first sentence', () => {
    expect(firstSentence('It wrote 92.8 tokens a second. Then it stopped.')).toBe(
      'It wrote 92.8 tokens a second.',
    )
  })

  it('estimates reading time for English and Chinese', () => {
    expect(readingMinutes('word '.repeat(238 * 3))).toBe(3)
    expect(readingMinutes('字'.repeat(400 * 2))).toBe(2)
    expect(readingMinutes('')).toBe(1)
  })

  it('splits a Chinese title only between words', () => {
    const phrases = chinesePhrases('MacBook 上的免费模型 Qwen4，离 Claude 和 GPT 还有多远？')
    expect(phrases.join('')).toBe('MacBook 上的免费模型 Qwen4，离 Claude 和 GPT 还有多远？')
    // Punctuation never starts a line, and a two-character word is never split.
    expect(phrases.some((phrase) => /^[，。？]/.test(phrase))).toBe(false)
    expect(phrases).toContain('免费')
  })
})

describe('Prose typography', () => {
  it('turns straight quotes into typographic ones', () => {
    expect(smartQuotes(`the maker's own "cloud" in the '90s`)).toBe(
      'the maker’s own “cloud” in the ’90s',
    )
  })

  it('keeps a number on the line with its unit', () => {
    expect(keepUnits('5 minutes 25 seconds and 128 GB')).toBe(
      '5 minutes 25 seconds and 128 GB',
    )
    expect(keepUnits('5 分 25 秒')).toBe('5 分 25 秒')
    expect(keepUnits('5 apples')).toBe('5 apples')
  })

  it('shapes prompts, tables and quotes in parsed markdown', () => {
    const text = (value: string) => ({ type: 'text', value })
    const el = (tagName: string, children: unknown[], properties = {}) => ({
      type: 'element',
      tagName,
      properties,
      children,
    })
    const tree = {
      type: 'root',
      children: [
        el('p', [text("It's here: "), el('code', [text("it's")])]),
        el('blockquote', [el('p', [text('Replace every any.')])]),
        el('blockquote', [el('p', [el('em', [text('A pull quote.')])])]),
        el('table', [
          el('thead', [el('tr', [el('th', [text('Model')]), el('th', [text('Time')])])]),
          el('tbody', [
            el('tr', [el('td', [text('Claude')]), el('td', [text('54 s')])]),
            el('tr', [el('td', [text('Qwen')]), el('td', [text('325.5 s')])]),
          ]),
        ]),
      ],
    }
    rehypeFolioProse()(tree as never)
    const [paragraph, prompt, pull, wrapper] = tree.children as never as Array<
      ReturnType<typeof el>
    >

    // Quotes change in prose, never inside code.
    expect((paragraph.children[0] as { value: string }).value).toBe('It’s here: ')
    expect(((paragraph.children[1] as ReturnType<typeof el>).children[0] as { value: string }).value)
      .toBe("it's")

    expect(prompt.properties).toMatchObject({ className: ['prompt'] })
    expect((pull.properties as { className?: string[] }).className || []).not.toContain('prompt')

    expect(wrapper.tagName).toBe('div')
    expect(wrapper.properties).toMatchObject({ className: ['wr-table'] })
    const table = wrapper.children[0] as ReturnType<typeof el>
    const firstRow = (table.children[1] as ReturnType<typeof el>).children[0] as ReturnType<
      typeof el
    >
    const [rowHeader, time] = firstRow.children as Array<ReturnType<typeof el>>
    expect(rowHeader.tagName).toBe('th')
    expect(rowHeader.properties).toMatchObject({ scope: 'row' })
    expect((time.properties as { className?: string[] }).className).toContain('num')
  })

  it('right-aligns Chinese durations but not prose cells', () => {
    const text = (value: string) => ({ type: 'text', value })
    const el = (tagName: string, children: unknown[], properties = {}) => ({
      type: 'element',
      tagName,
      properties,
      children,
    })
    const table = el('table', [
      el('thead', [el('tr', [el('th', [text('模型')]), el('th', [text('用时')]), el('th', [text('结果')])])]),
      el('tbody', [
        el('tr', [el('td', [text('Claude')]), el('td', [text('54 秒')]), el('td', [text('全部一致')])]),
        el('tr', [el('td', [text('Qwen')]), el('td', [text('5 分 25 秒')]), el('td', [text('全部一致')])]),
        el('tr', [el('td', [text('Grok')]), el('td', [text('30 分钟')]), el('td', [text('3 个不一致')])]),
      ]),
    ])
    const tree = { type: 'root', children: [table] }
    rehypeFolioProse()(tree as never)
    const rows = ((tree.children[0] as ReturnType<typeof el>).children[0] as ReturnType<typeof el>)
      .children[1] as ReturnType<typeof el>
    for (const row of rows.children as Array<ReturnType<typeof el>>) {
      const [, time, result] = row.children as Array<ReturnType<typeof el>>
      expect((time.properties as { className?: string[] }).className).toContain('num')
      expect((result.properties as { className?: string[] }).className || []).not.toContain('num')
    }
  })
})
