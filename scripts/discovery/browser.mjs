#!/usr/bin/env node
import { existsSync, readFileSync, writeFileSync } from 'node:fs'

const SITE_ORIGIN = 'https://www.aaronguo.com'
const ORDINARY_PATHS = [
  '/',
  '/zh',
  '/zh/blogs',
  '/zh/blogs/pqc-explained',
  '/riemann/zeros.html',
  '/learning/karpathy-understanding-ai-output/webb-output-lab.html',
]
const CHROME_PATHS = [
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Google Chrome Canary.app/Contents/MacOS/Google Chrome Canary',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/usr/bin/google-chrome',
  '/usr/bin/google-chrome-stable',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
]

function parseArgs(argv) {
  let baseUrl = ''
  let fixturePath = new URL('./questions.json', import.meta.url)
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a === '--base-url') baseUrl = argv[++i] || ''
    else if (a.startsWith('--base-url=')) baseUrl = a.slice(11)
    else if (a === '--fixture') fixturePath = argv[++i] || fixturePath
    else if (a.startsWith('--fixture=')) fixturePath = a.slice(10)
  }
  if (!baseUrl) throw new Error('Missing required --base-url <url> argument.')
  const parsed = new URL(baseUrl)
  const local =
    parsed.protocol === 'http:' && ['127.0.0.1', 'localhost', '[::1]'].includes(parsed.hostname)
  if (
    (!local && parsed.origin !== SITE_ORIGIN) ||
    parsed.username ||
    parsed.password ||
    parsed.pathname !== '/' ||
    parsed.search ||
    parsed.hash
  )
    throw new Error('Supply an HTTP loopback origin or the official production origin.')
  return { baseUrl: baseUrl.replace(/\/+$/, ''), baseOrigin: parsed.origin, fixturePath }
}

function launchOptions(args) {
  if (process.env.CHROME_PATH) {
    if (!existsSync(process.env.CHROME_PATH))
      throw new Error(`CHROME_PATH does not exist: ${process.env.CHROME_PATH}`)
    return { executablePath: process.env.CHROME_PATH, args }
  }
  const found = CHROME_PATHS.find((p) => existsSync(p))
  return found ? { executablePath: found, args } : { channel: 'chrome', args }
}

const toPath = (url) => {
  const u = new URL(url)
  return u.pathname + (u.hash || '')
}
const round4 = (n) => Math.round(n * 10000) / 10000
const emit = (report, code) => {
  writeFileSync(1, JSON.stringify(report, null, 2) + '\n')
  process.exit(code)
}
const failUnavailable = (
  id,
  path,
  detail,
  action,
  browser = { name: 'chromium', available: false },
) =>
  emit(
    {
      version: 1,
      browser,
      metrics: { caseCount: 0, passedCases: 0, issueCount: 1 },
      cases: [],
      issues: [{ id, path, detail, action }],
    },
    2,
  )

async function newContext(browser, baseOrigin, opts = {}) {
  const ctx = await browser.newContext({ locale: 'en-US', ...opts })
  await ctx.route(/^https?:\/\//i, (route) =>
    new URL(route.request().url()).origin === baseOrigin ? route.continue() : route.abort(),
  )
  return ctx
}

const callTool = (page, toolName, toolArgs = {}) =>
  page.evaluate(
    async ({ name, args }) => {
      const api = document.modelContext
      const tool = (await api.getTools()).find((t) => t.name === name)
      if (!tool) throw new Error(`Missing native tool: ${name}`)
      const out = await api.executeTool(tool, args)
      return typeof out === 'string' ? JSON.parse(out) : out
    },
    { name: toolName, args: toolArgs },
  )

async function runOrdinaryChecks(chromium, baseUrl, baseOrigin, issues) {
  const browser = await chromium.launch(
    launchOptions([
      '--disable-background-networking',
      '--disable-blink-features=WebMCP,WebMCPTesting',
    ]),
  )
  let passed = 0
  let pageErrors = 0
  try {
    for (const javaScriptEnabled of [true, false]) {
      const tag = javaScriptEnabled ? 'js' : 'nojs'
      const ctx = await newContext(browser, baseOrigin, { javaScriptEnabled })
      const page = await ctx.newPage()
      const errs = []
      let fetches = 0
      page.on('pageerror', (e) => errs.push(e.message))
      page.on('request', (r) => {
        if (r.url().includes('/content-index/')) fetches++
      })
      let ok = true
      const add = (id, path, detail, action) => {
        ok = false
        issues.push({ id, path, detail, action })
      }
      for (const path of ORDINARY_PATHS) {
        const res = await page.goto(baseUrl + path, { waitUntil: 'domcontentloaded' })
        if (!res?.ok()) {
          add(
            `ordinary-http-${tag}`,
            path,
            `Expected HTTP 200, got ${res?.status() ?? 'none'}.`,
            'Serve public pages cleanly.',
          )
          continue
        }
        const h1 = (
          (await page
            .locator('main h1')
            .first()
            .innerText()
            .catch(() => '')) || ''
        ).trim()
        const canonicals = await page.locator('link[rel=canonical]').count()
        if (!h1 || canonicals !== 1)
          add(
            `ordinary-markup-${tag}`,
            path,
            `Ordinary check failed (h1=${Boolean(h1)}, canonicals=${canonicals}).`,
            'Render main h1 and one canonical link.',
          )
        if (path === '/zh/blogs/pqc-explained') {
          const len = (await page.locator('main').innerText()).trim().length
          if (len <= 700)
            add(
              `ordinary-body-${tag}`,
              path,
              `Article body too short (${len} chars).`,
              'Prerender full article body for JS-off readers.',
            )
        }
        if (
          javaScriptEnabled &&
          (await page.evaluate(() => typeof document.modelContext)) !== 'undefined'
        ) {
          add(
            'ordinary-webmcp-disabled',
            path,
            'document.modelContext was defined in an ordinary browser.',
            'Do not polyfill document.modelContext.',
          )
        }
      }
      if (javaScriptEnabled) {
        // A missing preload once turned valid server HTML into a noindex 404 during hydration.
        for (const path of [
          '/blogs/marriott-timeshare-las-vegas',
          '/zh/learn/context-language-models',
        ]) {
          let blocked = false
          await page.route(
            (url) => url.pathname === path + '/_payload.json',
            (route) => {
              blocked = true
              return route.abort()
            },
          )
          const res = await page.goto(baseUrl + path, { waitUntil: 'networkidle' })
          const state = await page.evaluate(() => ({
            heading: document.querySelector('main h1')?.textContent?.trim(),
            canonical: [...document.querySelectorAll('link[rel=canonical]')].map((el) => el.href),
            noindex: [...document.querySelectorAll('meta[name=robots],meta[name=googlebot]')].some(
              (el) => /noindex/i.test(el.content),
            ),
            // Nuxt 5 inlines the first page's payload, so there may be no request to block.
            extracted: Boolean(document.getElementById('__NUXT_DATA__')?.dataset.src),
          }))
          if (
            (state.extracted && !blocked) ||
            res?.status() !== 200 ||
            !state.heading ||
            state.noindex ||
            state.canonical.length !== 1 ||
            state.canonical[0] !== SITE_ORIGIN + path
          )
            add(
              'ordinary-missing-payload',
              path,
              `Blocked payload: ${blocked}, HTTP ${res?.status()}, rendered ${JSON.stringify(state)}`,
              'Keep the original page and canonical indexable when an extracted payload fails.',
            )
        }
      }
      if (fetches > 0)
        add(
          `ordinary-no-prefetch-${tag}`,
          '/',
          `Ordinary visit fetched /content-index/ ${fetches} time(s).`,
          'Load catalog only when search_portfolio executes.',
        )
      pageErrors += errs.length
      if (errs.length)
        add(
          `ordinary-pageerror-${tag}`,
          '/',
          `Uncaught page errors: ${errs.join('; ')}`,
          'Guard portfolio-tools.js when modelContext is absent.',
        )
      if (ok) passed++
      await ctx.close()
    }
  } finally {
    await browser.close()
  }
  return { total: 2, passed, pageErrors }
}

async function main() {
  const { baseUrl, baseOrigin, fixturePath } = parseArgs(process.argv.slice(2))
  const fixture = JSON.parse(readFileSync(fixturePath, 'utf8'))
  const defaultTopK = fixture.defaultTopK || 3
  const issues = []
  const cases = []
  let chromium
  try {
    ;({ chromium } = await import('playwright-core'))
  } catch (err) {
    failUnavailable(
      'playwright-unavailable',
      '/',
      `playwright-core import failed: ${err.message}`,
      'Install playwright-core.',
    )
  }
  let browser
  try {
    browser = await chromium.launch(
      launchOptions([
        '--disable-background-networking',
        '--enable-features=WebMCPTesting',
        '--enable-blink-features=WebMCP,WebMCPTesting',
      ]),
    )
  } catch (err) {
    failUnavailable(
      'browser-unavailable',
      '/',
      `Chrome launch failed: ${err.message}`,
      'Install Google Chrome or set CHROME_PATH.',
    )
  }

  let browserVersion,
    checkCount = 0,
    checksPassed = 0,
    pageErrors = 0,
    searchHits = 0,
    top1Hits = 0,
    citationPassed = 0,
    rrSum = 0
  const check = (ok, id, path, detail, action) => {
    checkCount++
    if (ok) checksPassed++
    else issues.push({ id, path, detail, action })
  }

  try {
    browserVersion = browser.version()
    const ctx = await newContext(browser, baseOrigin)
    const page = await ctx.newPage()
    let fetches = 0
    page.on('request', (r) => {
      if (r.url().includes('/content-index/')) fetches++
    })
    page.on('pageerror', (e) => {
      pageErrors++
      issues.push({
        id: 'webmcp-pageerror',
        path: new URL(page.url()).pathname || '/',
        detail: `Uncaught page error: ${e.message}`,
        action: 'Fix runtime exceptions.',
      })
    })

    for (const path of ['/', '/zh', '/riemann/zeros.html']) {
      fetches = 0
      const res = await page.goto(baseUrl + path, { waitUntil: 'domcontentloaded' })
      if (!res?.ok()) {
        check(
          false,
          'site-unreachable',
          path,
          `HTTP ${res?.status() ?? 'none'} at ${path}.`,
          'Verify target server is running.',
        )
        continue
      }
      const hasApi = await page.evaluate(
        () =>
          typeof document.modelContext?.getTools === 'function' &&
          typeof document.modelContext?.executeTool === 'function',
      )
      if (!hasApi) {
        await browser.close()
        failUnavailable(
          'webmcp-unavailable',
          path,
          'Chrome lacks document.modelContext.getTools/executeTool.',
          'Use Chrome with WebMCP enabled.',
          { name: 'chromium', version: browserVersion, webMcp: false },
        )
      }
      const names = await page.evaluate(async () =>
        (await document.modelContext.getTools()).map((t) => t.name),
      )
      check(
        names.includes('search_portfolio') && names.includes('get_page_citation'),
        'tools-registered',
        path,
        `Missing tools at ${path}: [${names.join(', ')}].`,
        'Register search_portfolio and get_page_citation.',
      )
      check(
        fetches === 0,
        'no-prefetch',
        path,
        `Visiting ${path} fetched /content-index/ ${fetches} time(s).`,
        'Fetch /content-index/ only when search_portfolio runs.',
      )
    }

    if (issues.some((issue) => ['tools-registered', 'site-unreachable'].includes(issue.id))) {
      await browser.close()
      emit(
        {
          version: 1,
          coverageComplete: false,
          browser: { name: 'chromium', version: browserVersion },
          metrics: {
            caseCount: 0,
            passedCases: 0,
            checkCount,
            checksPassed,
            issueCount: issues.length,
          },
          cases,
          issues,
        },
        1,
      )
    }

    for (const [path, lang, query, kind] of [
      ['/', 'en', 'Vinci', 'project'],
      ['/zh', 'zh', '量子', 'article'],
    ]) {
      await page.goto(baseUrl + path, { waitUntil: 'domcontentloaded' })
      const res = await callTool(page, 'search_portfolio', { query, kind, limit: 2 })
      check(
        res.language === lang &&
          res.items.length >= 1 &&
          res.items.length <= 2 &&
          res.items.every((x) => x.kind === kind && x.url.startsWith(`${SITE_ORIGIN}/`)),
        `contract-filter-${lang}`,
        path,
        `Filter/default-locale failed for "${query}".`,
        'Preserve default locale, kind filter, limit, and canonical URLs.',
      )
    }

    await page.goto(baseUrl + '/', { waitUntil: 'domcontentloaded' })
    const astra = await callTool(page, 'search_portfolio', {
      language: 'zh',
      query: 'GPT-6.3 Astra 能听录音和看视频吗，和上一版有什么区别？',
    })
    check(
      astra.items[0]?.url === SITE_ORIGIN + '/zh/blogs/gpt-6-3-astra',
      'search-specific-tag-in-question',
      '/zh/blogs/gpt-6-3-astra',
      `Long question returned ${astra.items[0]?.url || 'no match'}.`,
      'Retain a specific, complete product name in a conversational query.',
    )
    for (const [id, language, query] of [
      ['no-match-only-grammar', 'en', 'the and a'],
      ['no-match-gibberish', 'en', 'nosuchresult_77238'],
      ['no-match-unrelated-en', 'en', 'best AI recipe for sourdough bread'],
      ['no-match-unrelated-zh', 'zh', '如何修理汽车变速箱故障'],
    ]) {
      const res = await callTool(page, 'search_portfolio', { query, language })
      check(
        res.total === 0 && res.items.length === 0,
        id,
        '/',
        `Unknown query "${query}" returned ${res.total} result(s).`,
        'Return zero results on unknown questions.',
      )
    }

    for (const [id, args] of [
      ['invalid-empty', { query: '' }],
      ['invalid-whitespace', { query: '   ' }],
      ['invalid-limit', { query: 'Vinci', limit: 40 }],
      ['invalid-language', { query: 'Vinci', language: 'fr' }],
    ]) {
      let rejected = false
      try {
        await callTool(page, 'search_portfolio', args)
      } catch {
        rejected = true
      }
      check(
        rejected,
        id,
        '/',
        `Invalid input ${JSON.stringify(args)} was not rejected.`,
        'Validate search_portfolio inputs.',
      )
    }

    for (const item of fixture.cases) {
      const topK = item.topK || defaultTopK
      await page.goto(baseUrl + (item.language === 'zh' ? '/zh' : '/'), {
        waitUntil: 'domcontentloaded',
      })
      const args = {
        query: item.query,
        language: item.language,
        limit: Math.max(topK, 5),
        ...(item.kind && { kind: item.kind }),
      }
      const res = await callTool(page, 'search_portfolio', args)
      const actualPaths = (res.items || []).map((x) => toPath(x.url))
      const idx = actualPaths.indexOf(item.expectedPath)
      const rank = idx >= 0 ? idx + 1 : null
      const inTopK = rank !== null && rank <= topK && res.language === item.language
      if (inTopK) {
        searchHits++
        if (rank === 1) top1Hits++
        rrSum += 1 / rank
      }

      let citationOk = false
      if (inTopK) {
        const matchedUrl = res.items[rank - 1].url
        fetches = 0
        const nav = await page.goto(baseUrl + toPath(matchedUrl), { waitUntil: 'domcontentloaded' })
        const cit = nav?.ok() ? await callTool(page, 'get_page_citation', {}) : null
        const expectedCanonical = SITE_ORIGIN + item.expectedPath.split('#')[0]
        const dateOk = !item.expectDate || /^\d{4}-\d{2}-\d{2}/.test(cit?.datePublished || '')
        citationOk = Boolean(
          nav?.ok() &&
            fetches === 0 &&
            matchedUrl.startsWith(`${SITE_ORIGIN}/`) &&
            cit?.title?.trim() &&
            cit?.description?.trim() &&
            cit?.url === expectedCanonical &&
            cit?.language?.startsWith(item.language) &&
            dateOk,
        )
        if (citationOk) citationPassed++
        else
          issues.push({
            id: `citation-${item.id}`,
            path: item.expectedPath,
            detail: `Citation failed for ${matchedUrl}: ${JSON.stringify(cit)}`,
            action: 'Expose valid title, canonical URL, language, description, and article date.',
          })
      } else {
        issues.push({
          id: `search-${item.id}`,
          path: item.expectedPath,
          detail: `Query "${item.query}" (${item.language}) missed top-${topK}; rank=${rank}, actual=[${actualPaths.join(', ')}].`,
          action: 'Improve general tokenization and ranking in public/portfolio-tools.js.',
        })
      }
      cases.push({
        id: item.id,
        language: item.language,
        query: item.query,
        expectedPath: item.expectedPath,
        actualPaths,
        rank,
        passed: inTopK && citationOk,
      })
    }

    await page.goto(baseUrl + '/blogs', { waitUntil: 'domcontentloaded' })
    await page.locator('main a[href*="/blogs/"]').first().click()
    await page.waitForURL(/\/blogs\/.+/)
    await page.waitForFunction(() =>
      document.querySelector('link[rel=canonical]')?.href.endsWith(location.pathname),
    )
    await page.waitForFunction(() =>
      Boolean(document.querySelector('meta[property="article:published_time"]')?.content),
    )
    const spaPath = new URL(page.url()).pathname
    const spaCit = await callTool(page, 'get_page_citation', {})
    check(
      spaCit.url === SITE_ORIGIN + spaPath && /^\d{4}-\d{2}-\d{2}/.test(spaCit.datePublished || ''),
      'spa-citation',
      spaPath,
      `SPA citation mismatch: ${JSON.stringify(spaCit)}`,
      'Update canonical and article:published_time on SPA navigation.',
    )
    await ctx.close()
  } finally {
    await browser.close()
  }

  const ordinary = await runOrdinaryChecks(chromium, baseUrl, baseOrigin, issues)
  checkCount += ordinary.total
  checksPassed += ordinary.passed
  pageErrors += ordinary.pageErrors
  const caseCount = cases.length
  const passedCases = cases.filter((c) => c.passed).length
  emit(
    {
      version: 1,
      browser: { name: 'chromium', version: browserVersion, webMcp: true },
      metrics: {
        caseCount,
        passedCases,
        searchHits,
        top1Hits,
        citationPassed,
        passRate: caseCount ? round4(passedCases / caseCount) : 0,
        mrr: caseCount ? round4(rrSum / caseCount) : 0,
        checkCount,
        checksPassed,
        pageErrors,
        issueCount: issues.length,
      },
      cases,
      issues,
    },
    issues.length === 0 ? 0 : 1,
  )
}

main().catch((err) =>
  emit(
    {
      version: 1,
      metrics: { caseCount: 0, passedCases: 0, issueCount: 1 },
      cases: [],
      issues: [
        {
          id: 'runner-error',
          path: '/',
          detail: err?.message || String(err),
          action: 'Check CLI args and target server.',
        },
      ],
    },
    2,
  ),
)
