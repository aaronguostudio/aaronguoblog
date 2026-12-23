// Browser agents can use these tools on the open page. The same public catalog also works over HTTP.
const context = document.modelContext
const kinds = ['project', 'article', 'note', 'lesson', 'signal']
const pageLanguage = () => (document.documentElement.lang.startsWith('zh') ? 'zh' : 'en')

const CJK_RE = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u
const LATIN_RE = /^[a-z0-9]+$/
const STOPWORDS = {
  en: new Set(
    'a an the and or but of to in on for with by at from as is are was were be been being do does did have has had how what why when where who which can could should would will into about that this these those it its my your our their his her i you we they'.split(
      ' ',
    ),
  ),
  zh: new Set(
    '的 了 在 是 我 你 他 她 它 这 那 和 与 或 也 都 就 很 更 把 被 给 让 对 从 到 为 吗 呢 吧 啊 什么 怎么 怎样 如何 为什么 为何 哪些 哪里 多少 有没有 到底 关于 一下 一个 一些 到了 可以 能否'.split(
      ' ',
    ),
  ),
}

const normalize = (text) =>
  String(text || '')
    .normalize('NFKC')
    .toLowerCase()
    .trim()

function stemEn(word) {
  const w = word.replace(/['’]s$/, '')
  if (!/^[a-z]{4,}$/.test(w)) return w
  if ((w.endsWith('ies') || w.endsWith('ied')) && w.length > 4) return w.slice(0, -3) + 'y'
  if (w.endsWith('ing') && w.length > 5)
    return w.slice(0, -3).replace(/([bcdfghjklmnpqrstvwxz])\1$/, '$1')
  if (w.endsWith('ed') && w.length > 4)
    return w.slice(0, -2).replace(/([bcdfghjklmnpqrstvwxz])\1$/, '$1')
  if (/(?:s|x|z|ch|sh)es$/.test(w) && w.length > 4) return w.slice(0, -2)
  return w.endsWith('s') && !w.endsWith('ss') && w.length > 3 ? w.slice(0, -1) : w
}

const segmentWords = (segmenter, text) =>
  [...segmenter.segment(text)]
    .filter((part) => part.isWordLike)
    .map((part) => part.segment.replace(/['’]s$/, ''))
    .filter(Boolean)

function extractQueryTerms(phrase, language, segmenter) {
  const stop = STOPWORDS[language]
  const raw = segmentWords(segmenter, phrase)
  const terms = []
  let cjkSingles = []
  const flush = () => {
    if (cjkSingles.length >= 2) {
      for (let i = 0; i < cjkSingles.length - 1; i++) terms.push(cjkSingles[i] + cjkSingles[i + 1])
    } else if (cjkSingles.length === 1) terms.push(cjkSingles[0])
    cjkSingles = []
  }
  for (const seg of raw) {
    if (stop.has(seg)) flush()
    else if (CJK_RE.test(seg) && [...seg].length === 1) cjkSingles.push(seg)
    else {
      flush()
      terms.push(seg)
    }
  }
  flush()
  const unique = [...new Set(terms)]
  return unique
}

function indexField(text, segmenter) {
  const norm = normalize(text)
  const exact = new Set()
  const stems = new Set()
  for (const seg of segmentWords(segmenter, norm)) {
    exact.add(seg)
    if (LATIN_RE.test(seg)) stems.add(stemEn(seg))
  }
  return { norm, exact, stems }
}

function matchField(term, field) {
  if (CJK_RE.test(term)) return field.norm.includes(term) ? 1 : 0
  if (field.exact.has(term)) return 1
  const stem = stemEn(term)
  if (field.stems.has(stem)) return 0.85
  if (
    stem.length >= 4 &&
    (field.stems.has(stem + 'e') || (stem.endsWith('e') && field.stems.has(stem.slice(0, -1))))
  )
    return 0.8
  return 0
}

function urlSlug(url) {
  try {
    const parsed = new URL(url, 'https://www.aaronguo.com')
    return ((parsed.pathname.split('/').pop() || '') + ' ' + parsed.hash.slice(1)).replace(
      /[-_]+/g,
      ' ',
    )
  } catch {
    return ''
  }
}

async function searchContent(input, { signal } = {}) {
  const { query, language = pageLanguage(), kind, limit = 5 } = input || {}
  if (
    typeof query !== 'string' ||
    !query.trim() ||
    query.length > 160 ||
    !['en', 'zh'].includes(language) ||
    (kind !== undefined && !kinds.includes(kind)) ||
    !Number.isInteger(limit) ||
    limit < 1 ||
    limit > 10
  ) {
    throw new TypeError(
      'Use 1–160 characters, en or zh, a listed content kind, and a limit of 1–10.',
    )
  }
  const response = await fetch('/content-index/' + language + '.json', { signal })
  if (!response.ok)
    throw new Error('The public content index could not be loaded. Please try again.')
  const catalog = await response.json()
  const segmenter = new Intl.Segmenter(language, { granularity: 'word' })
  const phrase = normalize(query)
  const queryWords = ' ' + segmentWords(segmenter, phrase).join(' ') + ' '
  const terms = extractQueryTerms(phrase, language, segmenter)
  if (!terms.length) return { language, total: 0, items: [] }
  const items = kind ? catalog.items.filter((item) => item.kind === kind) : catalog.items
  const docs = items.map((item) => ({
    item,
    title: indexField(item.title, segmenter),
    tags: indexField((item.tags || []).join(' '), segmenter),
    desc: indexField(item.description, segmenter),
    slug: indexField(urlSlug(item.url), segmenter),
  }))
  const totalDocs = docs.length || 1
  const uniqueTerms = new Set()
  const idf = new Map(
    terms.map((term) => {
      let df = 0
      for (const doc of docs) {
        if (
          matchField(term, doc.title) ||
          matchField(term, doc.tags) ||
          matchField(term, doc.desc) ||
          matchField(term, doc.slug)
        )
          df++
      }
      if (df === 1 && term.length >= 2) uniqueTerms.add(term)
      return [term, Math.log(1 + (totalDocs - df + 0.5) / (df + 0.5))]
    }),
  )
  const totalIdf = terms.reduce((sum, term) => sum + idf.get(term), 0) || 1
  const allowSubPhrase = CJK_RE.test(phrase) || phrase.includes(' ') || phrase.length >= 4
  const minMatched = terms.length <= 2 ? terms.length : 2
  const matches = []
  for (const doc of docs) {
    const fullText = doc.title.norm + ' ' + doc.desc.norm + ' ' + doc.tags.norm
    const exactPhrase = allowSubPhrase
      ? fullText.includes(phrase)
      : doc.title.exact.has(phrase) || doc.tags.exact.has(phrase) || doc.desc.exact.has(phrase)
    let matchedCount = 0
    const uniqueMatches = new Set()
    let matchedIdf = 0
    let fieldScore = 0
    for (const term of terms) {
      const best = Math.max(
        matchField(term, doc.title) * 2.6,
        matchField(term, doc.tags) * 1.8,
        matchField(term, doc.desc) * 1.3,
        matchField(term, doc.slug) * 0.9,
      )
      if (best > 0) {
        matchedCount++
        if (uniqueTerms.has(term)) uniqueMatches.add(LATIN_RE.test(term) ? stemEn(term) : term)
        const weight = idf.get(term)
        matchedIdf += weight
        fieldScore += weight * best
      }
    }
    const idfCoverage = matchedIdf / totalIdf
    if (!exactPhrase && matchedCount < minMatched) continue
    if (!exactPhrase && idfCoverage < 0.38 && uniqueMatches.size < 2) {
      // A full multiword tag containing a term unique to this entry can also
      // identify it when the rest of a conversational question is unfamiliar.
      const namedTag =
        uniqueMatches.size &&
        doc.item.tags?.some((tag) => {
          const words = segmentWords(segmenter, normalize(tag))
          return (
            words.length > 1 &&
            words.some((word) => uniqueTerms.has(word)) &&
            queryWords.includes(' ' + words.join(' ') + ' ')
          )
        })
      if (!namedTag) continue
    }
    let score = fieldScore * (0.4 + idfCoverage)
    if (doc.title.norm === phrase) score += 100
    else if (doc.title.norm.includes(phrase) && (allowSubPhrase || doc.title.exact.has(phrase)))
      score += 25
    else if (exactPhrase) score += 8
    matches.push({ item: doc.item, score })
  }
  matches.sort(
    (a, b) =>
      b.score - a.score ||
      (b.item.date || '').localeCompare(a.item.date || '') ||
      a.item.url.localeCompare(b.item.url),
  )
  return {
    language,
    total: matches.length,
    items: matches.slice(0, limit).map((match) => match.item),
  }
}

function pageCitation() {
  const canonical = document.querySelector('link[rel="canonical"]')?.href
  if (!canonical || document.querySelector('meta[name="robots"][content*="noindex"]')) {
    throw new Error('This page has no public citation.')
  }
  const read = (property) => document.querySelector('meta[property="' + property + '"]')?.content
  return {
    title: document.title,
    url: canonical,
    language: document.documentElement.lang,
    description: document.querySelector('meta[name="description"]')?.content || '',
    ...(read('article:published_time') && { datePublished: read('article:published_time') }),
  }
}

if (typeof context?.registerTool === 'function') {
  const tools = [
    {
      name: 'search_portfolio',
      description:
        'Find Aaron Guo’s published projects, writing, notes, lessons, or Signal editions. Use a question or keywords in English or Chinese. Each result links to its original source.',
      inputSchema: {
        type: 'object',
        required: ['query'],
        additionalProperties: false,
        properties: {
          query: { type: 'string', minLength: 1, maxLength: 160 },
          language: {
            type: 'string',
            enum: ['en', 'zh'],
            description: 'Defaults to the language of the current page.',
          },
          kind: { type: 'string', enum: kinds },
          limit: { type: 'integer', minimum: 1, maximum: 10, default: 5 },
        },
      },
      annotations: { readOnlyHint: true },
      execute: searchContent,
    },
    {
      name: 'get_page_citation',
      description:
        'Get the title, original URL, language, summary, and publication date when available for the currently open portfolio page.',
      inputSchema: { type: 'object', properties: {}, additionalProperties: false },
      annotations: { readOnlyHint: true },
      execute: pageCitation,
    },
  ]
  const registration = Promise.all(
    tools.map((tool) => Promise.resolve().then(() => context.registerTool(tool))),
  ).catch((error) => console.warn('Portfolio tools could not register.', error))
  context.waitForToolsUntil?.(registration)
}
