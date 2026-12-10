import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { seoData } from '../data'
import {
  ARTICLE_JSONLD_KEY,
  BREADCRUMB_JSONLD_KEY,
  buildArticleSchema,
  createArticleJsonLdHead,
  serializeJsonLd,
} from '../utils/article-schema'
import { toIsoDate } from '../utils/date'

const root = process.cwd()
const expectedPersonId = new URL('/about#person', seoData.mySite).href
const expectedAboutUrl = new URL('/about', seoData.mySite).href

describe('toIsoDate', () => {
  it('parses valid ISO calendar dates, ISO timestamps, and blog ordinal dates', () => {
    expect(toIsoDate('2026-07-16')).toBe('2026-07-16')
    expect(toIsoDate('2026-12-04')).toBe('2026-12-04')
    expect(toIsoDate('2026-07-10T00:00:00.000Z')).toBe('2026-07-10T00:00:00.000Z')
    expect(toIsoDate('4th May 2025')).toBe('2025-05-04')
    expect(toIsoDate('1st Mar 2026')).toBe('2026-03-01')
    expect(toIsoDate('22nd Feb 2026')).toBe('2026-02-22')
    expect(toIsoDate('3rd Dec 2026')).toBe('2026-12-03')
  })

  it('returns undefined for missing, placeholder, or impossible dates instead of today', () => {
    expect(toIsoDate(undefined)).toBeUndefined()
    expect(toIsoDate('')).toBeUndefined()
    expect(toIsoDate('not-date-available')).toBeUndefined()
    expect(toIsoDate('no-date')).toBeUndefined()
    expect(toIsoDate('2026-02-30')).toBeUndefined()
    expect(toIsoDate('31st Feb 2026')).toBeUndefined()
    expect(toIsoDate('2026-13-01')).toBeUndefined()
  })
})

describe('buildArticleSchema', () => {
  it('builds a BlogPosting with canonical URLs, project-wide Person @id, and no fabricated dateModified', () => {
    const schema = buildArticleSchema({
      type: 'BlogPosting',
      path: '/blogs/47.pqc-explained/',
      locale: 'en',
      headline: 'Post-Quantum Cryptography Explained',
      description: 'How quantum-resistant algorithms work in practice.',
      datePublished: '6th Dec 2026',
      image: '/blogs-img/2026-12-06-pqc.jpg',
      articleSection: 'AI-Native Systems',
      keywords: ['cryptography', 'security'],
    })

    expect(schema).toEqual({
      '@context': 'https://schema.org',
      '@type': 'BlogPosting',
      '@id': 'https://www.aaronguo.com/blogs/47.pqc-explained#article',
      url: 'https://www.aaronguo.com/blogs/47.pqc-explained',
      mainEntityOfPage: {
        '@type': 'WebPage',
        '@id': 'https://www.aaronguo.com/blogs/47.pqc-explained',
      },
      headline: 'Post-Quantum Cryptography Explained',
      description: 'How quantum-resistant algorithms work in practice.',
      datePublished: '2026-12-06',
      image: 'https://www.aaronguo.com/blogs-img/2026-12-06-pqc.jpg',
      inLanguage: 'en',
      author: {
        '@type': 'Person',
        '@id': expectedPersonId,
        name: 'Aaron Guo',
        url: expectedAboutUrl,
      },
      articleSection: 'AI-Native Systems',
      keywords: ['cryptography', 'security'],
    })
    expect(schema).not.toHaveProperty('dateModified')
  })

  it('self-identifies localized zh translations with distinct URL, @id, and zh-CN inLanguage', () => {
    const schema = buildArticleSchema({
      type: 'Article',
      path: '/zh/notes/rest-is-part-of-the-ai-stack',
      locale: 'zh',
      headline: '休息也是 AI 栈的一部分',
      description: '为什么节奏和恢复决定产出质量。',
      datePublished: '2026-07-10',
    })

    expect(schema?.url).toBe('https://www.aaronguo.com/zh/notes/rest-is-part-of-the-ai-stack')
    expect(schema?.mainEntityOfPage).toEqual({
      '@type': 'WebPage',
      '@id': 'https://www.aaronguo.com/zh/notes/rest-is-part-of-the-ai-stack',
    })
    expect(schema?.['@id']).toBe(
      'https://www.aaronguo.com/zh/notes/rest-is-part-of-the-ai-stack#article',
    )
    expect(schema?.inLanguage).toBe('zh-CN')
    expect(schema).not.toHaveProperty('image')
    expect(schema).not.toHaveProperty('dateModified')
  })

  it('builds a LearningResource with real dateModified and public citations', () => {
    const schema = buildArticleSchema({
      type: 'LearningResource',
      path: '/learn/document-visual-language',
      locale: 'en',
      headline: 'Document Visual Language',
      description: 'How layout and typography structure documents.',
      datePublished: '2026-07-18',
      dateModified: '2026-08-03',
      image: '/learn-img/document-visual-language/og-1200x627.jpg',
      about: 'Document design',
      keywords: ['typography', 'design-systems'],
      sources: [
        { title: 'WCAG 2.2', url: 'https://www.w3.org/TR/WCAG22/' },
        { title: 'Duplicate WCAG', url: 'https://www.w3.org/TR/WCAG22/' },
        { title: 'Private Drive', url: 'https://drive.google.com/file/d/secret/view' },
      ],
    })

    expect(schema?.['@type']).toBe('LearningResource')
    expect(schema?.datePublished).toBe('2026-07-18')
    expect(schema?.dateModified).toBe('2026-08-03')
    expect(schema?.about).toBe('Document design')
    expect(schema?.citation).toEqual([
      {
        '@type': 'CreativeWork',
        name: 'WCAG 2.2',
        url: 'https://www.w3.org/TR/WCAG22/',
      },
    ])
  })

  it('models a dated Signal edition as a compilation with deduplicated public source references', () => {
    const schema = buildArticleSchema({
      type: 'Article',
      additionalType: 'https://schema.org/Collection',
      path: '/signal/editions/2026-12-04',
      locale: 'en',
      headline: 'What does the test score tell you?',
      description: 'Three examples of what gets lost in a summary score.',
      datePublished: '2026-12-04',
      image: '/signal/covers/2026-12-04.webp',
      articleSection: 'Signal',
      isPartOf: { name: 'Signal', path: '/signal/editions' },
      sources: [
        { title: 'Zero score run', url: 'https://zenn.dev/shinyahayakawa/articles/c722002373b62b' },
        { url: 'https://zenn.dev/shinyahayakawa/articles/c722002373b62b' },
        { title: 'Private Notion', url: 'https://www.notion.so/private-page' },
        { title: 'Bad scheme', url: 'javascript:alert(1)' },
        {
          title: 'Pacing frontier',
          url: 'https://www.anthropic.com/research/measuring-capabilities-pacing-frontier',
        },
      ],
    })

    expect(schema?.['@type']).toBe('Article')
    expect(schema?.additionalType).toBe('https://schema.org/Collection')
    expect(schema?.isPartOf).toEqual({
      '@type': 'CollectionPage',
      name: 'Signal',
      url: 'https://www.aaronguo.com/signal/editions',
    })
    expect(schema?.citation).toEqual([
      {
        '@type': 'CreativeWork',
        name: 'Zero score run',
        url: 'https://zenn.dev/shinyahayakawa/articles/c722002373b62b',
      },
      {
        '@type': 'CreativeWork',
        name: 'Pacing frontier',
        url: 'https://www.anthropic.com/research/measuring-capabilities-pacing-frontier',
      },
    ])
    expect(schema).not.toHaveProperty('dateModified')
  })

  it('never invents Aaron Guo when another author is credited or author is omitted', () => {
    const guest = buildArticleSchema({
      type: 'BlogPosting',
      path: '/blogs/guest-post',
      locale: 'en',
      headline: 'Guest Post',
      author: 'Jane Doe',
    })
    expect(guest?.author).toEqual({ '@type': 'Person', name: 'Jane Doe' })

    const anonymous = buildArticleSchema({
      type: 'Article',
      path: '/blogs/unsigned',
      locale: 'en',
      headline: 'Unsigned Entry',
      author: null,
    })
    expect(anonymous).not.toHaveProperty('author')
  })

  it('returns null for drafts or missing required fields and strips placeholder values', () => {
    expect(
      buildArticleSchema({
        type: 'BlogPosting',
        path: '/blogs/draft-post',
        locale: 'en',
        headline: 'Draft',
        published: false,
      }),
    ).toBeNull()

    expect(
      buildArticleSchema({
        type: 'BlogPosting',
        path: '/blogs/missing-title',
        locale: 'en',
        headline: '   ',
      }),
    ).toBeNull()

    const sparse = buildArticleSchema({
      type: 'BlogPosting',
      path: '/blogs/sparse',
      locale: 'en',
      headline: 'Real Title',
      description: 'no-description available',
      datePublished: 'not-date-available',
      image: '#',
    })
    expect(sparse?.headline).toBe('Real Title')
    expect(sparse).not.toHaveProperty('description')
    expect(sparse).not.toHaveProperty('datePublished')
    expect(sparse).not.toHaveProperty('image')
  })
})

describe('safe JSON-LD serialization and Unhead head entry', () => {
  it('escapes </script>, HTML characters, and Unicode line separators while preserving JSON.parse round-trip', () => {
    const payload = {
      headline: 'Safe </script><script>alert(1)</script> & <!-- comment -->\u2028\u2029',
    }
    const serialized = serializeJsonLd(payload)

    expect(serialized).not.toContain('</script>')
    expect(serialized).not.toContain('<')
    expect(serialized).not.toContain('>')
    expect(serialized).not.toContain('&')
    expect(serialized).not.toContain('\u2028')
    expect(serialized).not.toContain('\u2029')
    expect(JSON.parse(serialized)).toEqual(payload)
  })

  it('produces a single keyed Unhead application/ld+json script entry for deduplication across routes and locales', () => {
    const enHead = createArticleJsonLdHead({
      type: 'BlogPosting',
      path: '/blogs/test-post',
      locale: 'en',
      headline: 'English </script> Headline',
      datePublished: '6th Dec 2026',
    })
    const zhHead = createArticleJsonLdHead({
      type: 'BlogPosting',
      path: '/zh/blogs/test-post',
      locale: 'zh',
      headline: '中文标题',
      datePublished: '6th Dec 2026',
    })

    expect(enHead.script).toHaveLength(1)
    expect(zhHead.script).toHaveLength(1)
    expect(enHead.script[0].key).toBe(ARTICLE_JSONLD_KEY)
    expect(zhHead.script[0].key).toBe(ARTICLE_JSONLD_KEY)
    expect(enHead.script[0].type).toBe('application/ld+json')
    expect(enHead.script[0].textContent).not.toContain('</script>')
    expect(JSON.parse(enHead.script[0].textContent)).toMatchObject({
      '@type': 'BlogPosting',
      headline: 'English </script> Headline',
      inLanguage: 'en',
    })
    expect(JSON.parse(zhHead.script[0].textContent)).toMatchObject({
      '@type': 'BlogPosting',
      headline: '中文标题',
      inLanguage: 'zh-CN',
      url: 'https://www.aaronguo.com/zh/blogs/test-post',
    })
  })

  it('adds a BreadcrumbList that ends with the page itself when a trail is given', () => {
    const head = createArticleJsonLdHead({
      type: 'BlogPosting',
      path: '/zh/blogs/pqc-explained/',
      locale: 'zh',
      headline: '后量子密码',
      datePublished: '6th Dec 2026',
      breadcrumbs: [
        { name: 'Aaron Guo', path: '/zh' },
        { name: '写作', path: '/zh/blogs' },
      ],
    })
    expect(head.script.map((entry) => entry.key)).toEqual([ARTICLE_JSONLD_KEY, BREADCRUMB_JSONLD_KEY])
    expect(JSON.parse(head.script[1].textContent)).toEqual({
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Aaron Guo', item: 'https://www.aaronguo.com/zh' },
        { '@type': 'ListItem', position: 2, name: '写作', item: 'https://www.aaronguo.com/zh/blogs' },
        {
          '@type': 'ListItem',
          position: 3,
          name: '后量子密码',
          item: 'https://www.aaronguo.com/zh/blogs/pqc-explained',
        },
      ],
    })
  })

  it('leaves breadcrumbs out when a crumb is incomplete or the article is not public', () => {
    const base = {
      type: 'BlogPosting' as const,
      path: '/blogs/a',
      locale: 'en',
      headline: 'A',
    }
    expect(
      createArticleJsonLdHead({ ...base, breadcrumbs: [{ name: '', path: '/blogs' }] }).script,
    ).toHaveLength(1)
    expect(
      createArticleJsonLdHead({
        ...base,
        published: false,
        breadcrumbs: [{ name: 'Writing', path: '/blogs' }],
      }).script,
    ).toEqual([])
  })

  it('gives every detail page a breadcrumb trail', () => {
    for (const file of [
      'pages/blogs/[blog].vue',
      'pages/notes/[slug].vue',
      'pages/learn/[slug].vue',
      'pages/signal/editions/[date].vue',
    ]) {
      expect(readFileSync(join(root, file), 'utf8'), file).toMatch(/breadcrumbs: \[/)
    }
  })

  it('emits an empty script array when schema input is null or draft', () => {
    expect(createArticleJsonLdHead(null).script).toEqual([])
    expect(
      createArticleJsonLdHead({
        type: 'Article',
        path: '/notes/draft',
        locale: 'en',
        headline: 'Draft note',
        published: false,
      }).script,
    ).toEqual([])
  })
})

describe('article detail page wiring boundaries', () => {
  it('attaches article JSON-LD only to detail pages and not index pages or shared index components', () => {
    const detailPages = [
      'pages/blogs/[blog].vue',
      'pages/notes/[slug].vue',
      'pages/learn/[slug].vue',
      'pages/signal/editions/[date].vue',
    ]
    const indexPages = [
      'pages/blogs/index.vue',
      'pages/notes/index.vue',
      'pages/learn/index.vue',
      'pages/signal/index.vue',
      'pages/signal/editions/index.vue',
      'components/signal/ReadingDesk.vue',
    ]

    for (const file of detailPages) {
      expect(readFileSync(join(root, file), 'utf8')).toContain('useArticleJsonLd')
    }
    for (const file of indexPages) {
      expect(readFileSync(join(root, file), 'utf8')).not.toContain('useArticleJsonLd')
    }
  })
})
