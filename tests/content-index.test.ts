import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import { buildContentIndex, toIndexDate } from '../server/utils/content-index'

// The queries need Nuxt's generated manifest; these tests cover the pure index builder.
vi.mock('@nuxt/content/server', () => ({ queryCollection: vi.fn() }))

const site = 'https://www.aaronguo.com'
const root = process.cwd()

const article = (slug: string, meta: Record<string, unknown>, locale = 'en') => ({
  id: `${locale}/blogs/${locale}/1.${slug}.md`,
  path: `/blogs/${locale}/${slug}`,
  title: `Title ${slug}`,
  description: `About ${slug}`,
  body: { type: 'minimark', value: ['secret body'] },
  meta: { image: '/blogs-img/private.webp', ...meta },
})

function sources() {
  return {
    articles: [
      article('older', { date: '3rd Dec 2026', published: true, tags: ['ai', 'ai', ''] }),
      article('newer', { date: '6th Dec 2026', published: true }),
      article('draft', { date: '7th Dec 2026', published: false }),
      article('unmarked', { date: '7th Dec 2026' }),
      article('flagged', { date: '7th Dec 2026', published: true, draft: true }),
    ],
    notes: [
      {
        path: '/notes/en/slow-iteration',
        title: 'Slow iteration',
        summary: 'A summary',
        hook: 'A hook',
        date: '2026-10-07',
        topics: ['craft'],
        published: true,
        socialImage: '/notes-img/x.jpg',
      },
      { path: '/notes/en/hidden-note', title: 'Hidden note', date: '2026-10-08', published: false },
    ],
    lessons: [
      {
        path: '/learn/en/idempotency',
        title: 'Idempotency',
        description: 'Retry safely.',
        date: '2026-07-16',
        updated: '2026-08-01',
        tags: ['reliability'],
        published: true,
        sources: [{ title: 'src', url: 'https://example.com/private-source' }],
      },
      { path: '/learn/en/hidden-lesson', title: 'Hidden lesson', date: '2026-07-17' },
    ],
    projects: [
      {
        stem: 'projects/en/tesra',
        title: 'Tesra',
        description: 'A library.',
        meta: { published: true, featured: true, order: 10, tech: ['Next.js'], github: 'https://github.com/x/private' },
      },
      {
        stem: 'projects/en/vinci',
        title: 'Vinci',
        description: 'Agents.',
        meta: { published: true, featured: true, order: 0, caseStudy: '/build/vinci' },
      },
      { stem: 'projects/en/plain', title: 'Plain', description: '', meta: { published: true, order: 1 } },
      { stem: 'projects/en/hidden-project', title: 'Hidden project', meta: { published: false } },
      { stem: 'projects/en/unmarked-project', title: 'Unmarked project', meta: {} },
    ],
    signals: [
      {
        date: '2026-12-03',
        cover: 'atlas',
        headline: { en: 'Older signal', zh: '较早信号' },
        intro: { en: 'Older intro', zh: '较早导语' },
        items: [{ id: 'x', evidence: 'https://example.com/evidence' }],
      },
      {
        date: '2026-12-04',
        headline: { en: 'Newer signal', zh: '较新信号' },
        intro: { en: 'Newer intro', zh: '较新导语' },
      },
      { date: 'not-a-date', headline: { en: 'Broken signal', zh: '坏' }, intro: { en: '', zh: '' } },
      'garbage',
    ],
  }
}

describe('buildContentIndex', () => {
  it('returns the contract shape with absolute, citable English URLs in a stable order', () => {
    const index = buildContentIndex('en', sources())

    expect(index.version).toBe(1)
    expect(index.language).toBe('en')
    expect(index.items).toEqual([
      { kind: 'article', title: 'Title newer', description: 'About newer', url: `${site}/blogs/newer`, date: '2026-12-06' },
      { kind: 'article', title: 'Title older', description: 'About older', url: `${site}/blogs/older`, date: '2026-12-03', tags: ['ai'] },
      { kind: 'note', title: 'Slow iteration', description: 'A summary', url: `${site}/notes/slow-iteration`, date: '2026-10-07', tags: ['craft'] },
      { kind: 'lesson', title: 'Idempotency', description: 'Retry safely.', url: `${site}/learn/idempotency`, date: '2026-07-16', tags: ['reliability'] },
      { kind: 'project', title: 'Vinci', description: 'Agents.', url: `${site}/build/vinci` },
      { kind: 'project', title: 'Tesra', description: 'A library.', url: `${site}/build#tesra`, tags: ['Next.js'] },
      { kind: 'project', title: 'Plain', description: '', url: `${site}/build#plain` },
      { kind: 'signal', title: 'Newer signal', description: 'Newer intro', url: `${site}/signal/editions/2026-12-04`, date: '2026-12-04' },
      { kind: 'signal', title: 'Older signal', description: 'Older intro', url: `${site}/signal/editions/2026-12-03`, date: '2026-12-03' },
    ])
  })

  it('localizes Chinese URLs and copy', () => {
    const input = sources()
    const index = buildContentIndex('zh', {
      ...input,
      articles: [article('newer', { date: '6th Dec 2026', published: true }, 'zh')],
      notes: [{ ...input.notes[0], path: '/zh/notes/zh/slow-iteration' }],
      lessons: [{ ...input.lessons[0], path: '/zh/learn/zh/idempotency' }],
    })

    expect(index.language).toBe('zh')
    expect(index.items.map((entry) => entry.url)).toEqual([
      `${site}/zh/blogs/newer`,
      `${site}/zh/notes/slow-iteration`,
      `${site}/zh/learn/idempotency`,
      `${site}/zh/build/vinci`,
      `${site}/zh/build#tesra`,
      `${site}/zh/build#plain`,
      `${site}/zh/signal/editions/2026-12-04`,
      `${site}/zh/signal/editions/2026-12-03`,
    ])
    expect(index.items.at(-1)).toMatchObject({ title: '较早信号', description: '较早导语' })
  })

  it('never lists a draft, an entry without explicit published: true, or a malformed edition', () => {
    const titles = buildContentIndex('en', sources()).items.map((entry) => entry.title)

    for (const hidden of [
      'Title draft',
      'Title unmarked',
      'Title flagged',
      'Hidden note',
      'Hidden lesson',
      'Hidden project',
      'Unmarked project',
      'Broken signal',
    ]) {
      expect(titles).not.toContain(hidden)
    }
  })

  it('exposes only the public fields, with no frontmatter internals or email', () => {
    const index = buildContentIndex('en', sources())
    const allowed = ['kind', 'title', 'description', 'url', 'date', 'tags']

    for (const entry of index.items) {
      expect(Object.keys(entry).filter((key) => !allowed.includes(key))).toEqual([])
    }
    const json = JSON.stringify(index)
    for (const leak of ['secret body', 'private', 'evidence', 'notes-img', '2026-08-01', '@']) {
      expect(json).not.toContain(leak)
    }
  })

  it('lists every published entry instead of a clipped first page', () => {
    const articles = Array.from({ length: 250 }, (_, number) =>
      article(`post-${number}`, { date: '2026-01-01', published: true }),
    )

    expect(buildContentIndex('en', { articles }).items).toHaveLength(250)
  })

  it('omits an absent or invalid date instead of inventing one', () => {
    const index = buildContentIndex('en', {
      articles: [
        article('no-date', { published: true }),
        article('bad-date', { published: true, date: 'someday' }),
        article('impossible', { published: true, date: '2026-02-31' }),
      ],
    })

    expect(index.items).toHaveLength(3)
    for (const entry of index.items) expect('date' in entry).toBe(false)
  })

  it('gives the same order whatever order the source rows arrive in', () => {
    const input = sources()
    const reversed = Object.fromEntries(
      Object.entries(input).map(([key, rows]) => [key, [...rows].reverse()]),
    )

    expect(buildContentIndex('en', reversed)).toEqual(buildContentIndex('en', input))
  })
})

describe('toIndexDate', () => {
  it('normalizes the date formats used across the content folders', () => {
    expect(toIndexDate('6th Dec 2026')).toBe('2026-12-06')
    expect(toIndexDate('1st Jul 2026')).toBe('2026-07-01')
    expect(toIndexDate('2026-10-07')).toBe('2026-10-07')
    expect(toIndexDate('2026-10-07T00:00:00.000Z')).toBe('2026-10-07')
    expect(toIndexDate('')).toBeUndefined()
    expect(toIndexDate(undefined)).toBeUndefined()
  })
})

describe('catalog against the repository content', () => {
  function frontmatterValue(markdown: string, key: string) {
    const value = new RegExp(`^${key}:\\s*(.*)$`, 'm').exec(markdown.split(/^---$/m)[1] ?? '')?.[1]
    return value?.trim().replace(/^(['"])(.*)\1$/, '$2')
  }

  function projectRows(locale: 'en' | 'zh') {
    const directory = join(root, 'content', 'projects', locale)
    return readdirSync(directory)
      .filter((name) => name.endsWith('.md'))
      .map((name) => {
        const markdown = readFileSync(join(directory, name), 'utf8')
        const published = frontmatterValue(markdown, 'published')
        return {
          stem: `projects/${locale}/${name.replace(/\.md$/, '')}`,
          title: frontmatterValue(markdown, 'title'),
          description: frontmatterValue(markdown, 'description'),
          meta: {
            published: published === undefined ? undefined : published === 'true',
            caseStudy: frontmatterValue(markdown, 'caseStudy'),
          },
        }
      })
  }

  it.each(['en', 'zh'] as const)('links every published %s project and no draft', (locale) => {
    const rows = projectRows(locale)
    const home = locale === 'zh' ? `${site}/zh` : site
    const expected = rows
      .filter((row) => row.meta.published === true)
      .map((row) => home + (row.meta.caseStudy || `/build#${row.stem.split('/').at(-1)}`))
      .sort()

    const urls = buildContentIndex(locale, { projects: rows }).items.map((entry) => entry.url)

    expect(expected.length).toBeGreaterThan(1)
    expect(expected.length).toBeLessThan(rows.length)
    expect([...urls].sort()).toEqual(expected)
    expect(urls.join(' ')).not.toContain('clawmemory')
  })

  it('lists one dated page per Signal edition file', () => {
    const directory = join(root, 'data', 'signal', 'editions')
    const files = readdirSync(directory).filter((name) => /^\d{4}-\d{2}-\d{2}\.json$/.test(name))
    const signals = files.map((name) => JSON.parse(readFileSync(join(directory, name), 'utf8')))

    for (const locale of ['en', 'zh'] as const) {
      const items = buildContentIndex(locale, { signals }).items
      const home = locale === 'zh' ? `${site}/zh` : site

      expect(items.map((entry) => entry.url).sort()).toEqual(
        files.map((name) => `${home}/signal/editions/${name.replace('.json', '')}`).sort(),
      )
      expect(items.every((entry) => entry.kind === 'signal' && entry.title && entry.description)).toBe(true)
    }
  })
})
