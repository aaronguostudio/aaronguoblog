// Browser agents can use these tools on the open page. The same public catalog also works over HTTP.
const context = document.modelContext
const kinds = ['project', 'article', 'note', 'lesson', 'signal']
const pageLanguage = () => (document.documentElement.lang.startsWith('zh') ? 'zh' : 'en')

function normalize(text) {
  return text.normalize('NFKC').toLowerCase().trim()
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
  const phrase = normalize(query)
  const words = [...new Intl.Segmenter(language, { granularity: 'word' }).segment(phrase)]
    .filter((part) => part.isWordLike)
    .map((part) => part.segment)
  const matches = []
  for (const item of catalog.items) {
    if (kind && item.kind !== kind) continue
    const title = normalize(item.title)
    const keywords = normalize([item.description, ...(item.tags || [])].join(' '))
    const full = title + ' ' + keywords
    if (!full.includes(phrase) && (!words.length || !words.every((word) => full.includes(word))))
      continue
    const score =
      (title === phrase ? 100 : 0) +
      (title.includes(phrase) ? 25 : 0) +
      (keywords.includes(phrase) ? 5 : 0) +
      words.filter((word) => title.includes(word)).length
    matches.push({ item, score })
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
        'Find Aaron Guo’s published projects, writing, notes, lessons, or Signal editions. Use short keywords in the requested language. Each result links to its original source.',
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
