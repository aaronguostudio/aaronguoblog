import { existsSync, globSync, readFileSync } from 'node:fs'
import { expect, it, vi } from 'vitest'

const origin = 'https://www.aaronguo.com'
const lab = '/learning/karpathy-understanding-ai-output/'
const pairs = [
  ['/riemann/zeros.html', '/riemann/zeros-zh.html'],
  [`${lab}understanding-lab.html`, `${lab}understanding-lab-zh.html`],
  [`${lab}webb-output-lab-en.html`, `${lab}webb-output-lab.html`],
  ['/aaron-studio-youtube.html', '/aaron-studio-youtube-zh.html'],
] as const

function attrs(tag: string) {
  return Object.fromEntries([...tag.matchAll(/([\w:-]+)\s*=\s*(["'])(.*?)\2/g)].map(([, key, , value]) => [key, value]))
}

const pages = pairs.flatMap(([en, zh]) => {
  const alternates = { 'en-US': origin + en, 'zh-CN': origin + zh, 'x-default': origin + en }
  return [
    { path: en, locale: 'en-US', alternates, en, zh },
    { path: zh, locale: 'zh-CN', alternates, en, zh },
  ]
})

for (const { path, locale, alternates, en, zh } of pages) {
  function readPage() {
    expect(existsSync(`public${path}`), `Missing page ${path}`).toBe(true)
    const html = readFileSync(`public${path}`, 'utf8')
    const head = html.split(/<body\b/i, 1)[0]
    const meta = [...head.matchAll(/<meta\b[^>]*>/gi)].map(([tag]) => attrs(tag))
    const links = [...head.matchAll(/<link\b[^>]*>/gi)].map(([tag]) => attrs(tag))
    return { html, head, links, meta: (key: string) => meta.find((tag) => (tag.name || tag.property) === key)?.content }
  }

  it(`${path} serves its localized text directly`, () => {
    const { html, head, meta } = readPage()
    const chinese = locale === 'zh-CN'
    expect(attrs(head.match(/<html\b[^>]*>/i)?.[0] ?? '').lang).toMatch(chinese ? /^zh-CN$/ : /^en(?:-US)?$/)
    const markup = html.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, '')
    const headings = [...markup.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)]
    expect(headings).toHaveLength(1)
    expect(markup).not.toMatch(/<template\b[^>]*\bid\s*=\s*(["'])document-zh\1/i)
    for (const [field, value] of Object.entries({
      title: head.match(/<title>([\s\S]*?)<\/title>/i)?.[1],
      description: meta('description'),
      'og:title': meta('og:title'),
      'og:description': meta('og:description'),
      h1: headings[0]?.[1].replace(/<[^>]*>/g, ''),
    })) {
      expect(value?.trim(), field).toBeTruthy()
      expect(/\p{Script=Han}/u.test(value ?? ''), field).toBe(chinese)
    }
  })

  it(`${path} declares its canonical, language and social links`, () => {
    const { html, links, meta } = readPage()
    expect(links.filter((link) => link.rel === 'canonical').map((link) => link.href)).toEqual([origin + path])
    const translations = links.filter((link) => link.rel === 'alternate' && link.hreflang)
    expect(translations).toHaveLength(3)
    expect(Object.fromEntries(translations.map((link) => [link.hreflang, link.href]))).toEqual(alternates)
    const image = meta('og:image') ?? ''
    expect(image).toMatch(/\.(?:jpe?g|png)$/i)
    expect(new URL(image, origin).origin).toBe(origin)
    expect(existsSync(`public${new URL(image, origin).pathname}`), image).toBe(true)
    for (const [key, value] of Object.entries({
      'og:url': origin + path,
      'og:type': 'website',
      'og:site_name': 'Aaron Guo',
      'og:locale': locale.replace('-', '_'),
      'twitter:card': 'summary_large_image',
      'twitter:site': '@aaronguostudio',
      'twitter:image': image,
    })) {
      expect(meta(key), key).toBe(value)
    }
    const folio = [...html.matchAll(/<script\b[^>]*>/gi)].map(([tag]) => attrs(tag))
      .find((tag) => tag.src === '/standalone/folio.js')
    for (const [code, sibling] of Object.entries({ en, zh })) {
      const target = new URL(folio?.[`data-${code}`] ?? '', origin)
      expect(target.origin + target.pathname).toBe(origin + sibling)
      expect(target.searchParams.has('lang')).toBe(false)
    }
  })
}

it('uses query-free standalone page links in content and Nuxt pages', () => {
  const pageNames = pages.map(({ path }) => path.split('/').at(-1)?.replace('.', '\\.')).join('|')
  const oldLink = new RegExp(`(?:${pageNames})\\?[^\\s"')#>]*\\blang=`, 'i')
  const files = globSync(['content/**/*.*', 'pages/**/*.*'])
  expect(files.filter((file) => oldLink.test(readFileSync(file, 'utf8')))).toEqual([])
})

it('registers each URL and its translations in the correct Nuxt sitemap', async () => {
  vi.stubGlobal('defineNuxtConfig', (config: unknown) => config)
  try {
    const { default: config } = await import('../nuxt.config')
    for (const { path, locale, alternates } of pages) {
      const urls = config.sitemap?.urls
      expect(urls, path).toContainEqual(expect.objectContaining({
        loc: origin + path,
        _sitemap: locale,
        alternatives: expect.arrayContaining(Object.entries(alternates).map(([hreflang, href]) => ({ hreflang, href }))),
      }))
    }
  } finally {
    vi.unstubAllGlobals()
  }
})
