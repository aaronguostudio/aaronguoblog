import { seoData } from '../data'
import { toIsoDate } from './date'

export const ARTICLE_JSONLD_KEY = 'article-jsonld'

export type ArticleSchemaType = 'BlogPosting' | 'Article' | 'LearningResource' | 'TechArticle'

export type ArticleSchemaInput = {
  type: ArticleSchemaType
  additionalType?: string
  path: string
  locale: string
  headline?: string | null
  description?: string | null
  datePublished?: string | null
  dateModified?: string | null
  image?: string | null
  author?: string | null
  published?: boolean
  articleSection?: string | null
  about?: string | null
  keywords?: Array<string | null | undefined>
  isPartOf?: { name: string; path: string }
  sources?: Array<{ title?: string | null; url?: string | null }>
  siteUrl?: string
}

const PLACEHOLDERS = new Set([
  'no-title',
  'no-title available',
  'no description',
  'no-description available',
  'no-date',
  'not-date-available',
  'no-img',
  '#',
])
const PRIVATE_HOSTS =
  /(^|\.)(localhost|local|internal|notion\.(com|so|site)|drive\.google\.com|docs\.google\.com)$/i

const cleanText = (value?: string | null): string | undefined => {
  if (typeof value !== 'string') return undefined
  const trimmed = value.trim()
  return trimmed && !PLACEHOLDERS.has(trimmed.toLowerCase()) ? trimmed : undefined
}

function resolveUrl(
  value: string | null | undefined,
  siteUrl: string,
  canonical = false,
): string | undefined {
  const cleaned = cleanText(value)
  if (!cleaned) return undefined
  try {
    const url = new URL(cleaned, siteUrl)
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return undefined
    if (canonical) {
      url.search = ''
      url.hash = ''
      url.pathname = url.pathname.replace(/\/+$/, '') || '/'
    }
    return url.href
  } catch {
    return undefined
  }
}

function normalizePublicUrl(value?: string | null): string | undefined {
  const cleaned = cleanText(value)
  if (!cleaned) return undefined
  try {
    const url = new URL(cleaned)
    if ((url.protocol !== 'https:' && url.protocol !== 'http:') || url.username || url.password)
      return undefined
    if (
      PRIVATE_HOSTS.test(url.hostname) ||
      /^(127\.|10\.|192\.168\.|0\.0\.0\.0|\[?::1\]?$)/.test(url.hostname)
    ) {
      return undefined
    }
    return url.href
  } catch {
    return undefined
  }
}

export function buildArticleSchema(input: ArticleSchemaInput): Record<string, unknown> | null {
  if (input.published === false) return null
  const siteUrl = input.siteUrl || seoData.mySite
  const url = resolveUrl(input.path, siteUrl, true)
  const headline = cleanText(input.headline)
  if (!url || !headline) return null

  const description = cleanText(input.description)
  const datePublished = toIsoDate(input.datePublished)
  const dateModified = toIsoDate(input.dateModified)
  const image = resolveUrl(input.image, siteUrl)

  const schema: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': input.type,
    ...(input.additionalType ? { additionalType: input.additionalType } : {}),
    '@id': `${url}#article`,
    url,
    mainEntityOfPage: { '@type': 'WebPage', '@id': url },
    headline,
    ...(description ? { description } : {}),
    ...(datePublished ? { datePublished } : {}),
    ...(dateModified ? { dateModified } : {}),
    ...(image ? { image } : {}),
    inLanguage: input.locale === 'zh' ? 'zh-CN' : 'en',
  }

  if (input.author !== null) {
    const credited = cleanText(input.author)
    schema.author =
      !credited || credited === 'Aaron Guo'
        ? {
            '@type': 'Person',
            '@id': new URL('/about#person', siteUrl).href,
            name: 'Aaron Guo',
            url: new URL('/about', siteUrl).href,
          }
        : { '@type': 'Person', name: credited }
  }
  const section = cleanText(input.articleSection)
  if (section) schema.articleSection = section
  const about = cleanText(input.about)
  if (about) schema.about = about
  const keywords = [
    ...new Set((input.keywords || []).map(cleanText).filter((v): v is string => Boolean(v))),
  ]
  if (keywords.length) schema.keywords = keywords
  if (input.isPartOf) {
    const partUrl = resolveUrl(input.isPartOf.path, siteUrl, true)
    const partName = cleanText(input.isPartOf.name)
    if (partUrl && partName)
      schema.isPartOf = { '@type': 'CollectionPage', name: partName, url: partUrl }
  }
  if (input.sources?.length) {
    const seen = new Set<string>()
    const citations = input.sources.reduce<Array<Record<string, string>>>((acc, source) => {
      const refUrl = normalizePublicUrl(source.url)
      if (!refUrl || seen.has(refUrl)) return acc
      seen.add(refUrl)
      const name = cleanText(source.title)
      acc.push(
        name
          ? { '@type': 'CreativeWork', name, url: refUrl }
          : { '@type': 'CreativeWork', url: refUrl },
      )
      return acc
    }, [])
    if (citations.length) schema.citation = citations
  }
  return schema
}

export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029')
}

export function createArticleJsonLdHead(input: ArticleSchemaInput | null) {
  const schema = input ? buildArticleSchema(input) : null
  if (!schema)
    return {
      script: [] as Array<{ key: string; type: 'application/ld+json'; textContent: string }>,
    }
  return {
    script: [
      {
        key: ARTICLE_JSONLD_KEY,
        type: 'application/ld+json' as const,
        textContent: serializeJsonLd(schema),
      },
    ],
  }
}

export function useArticleJsonLd(input: () => ArticleSchemaInput | null) {
  useHead(() => createArticleJsonLdHead(input()))
}
