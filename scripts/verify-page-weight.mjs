// Checks the built site for redundant article bodies, images and Signal data:
// list pages that shipped every article's full text in their payload, and
// article covers served as raw multi-megabyte files instead of through the image optimizer.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const output = process.argv[2] || fileURLToPath(new URL('../.output/public', import.meta.url))
const PAYLOAD_LIMIT = 512 * 1024
const LIST_PAGES = /^(zh\/)?(blogs|categories(\/[^/]+)?|topics\/[^/]+|playbooks|learn|notes)\/_payload\.json$/
const ARTICLE_PAGE = /^(zh\/)?blogs\/[^/]+\/index\.html$/

function* walk(dir) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) yield* walk(path)
    else yield path
  }
}

if (!existsSync(output)) throw new Error(`No build output at ${output}; run the build first.`)
const problems = []
let payloads = 0
let covers = 0
for (const path of walk(output)) {
  const file = relative(output, path)
  if (file.endsWith('_payload.json')) {
    payloads++
    const size = statSync(path).size
    if (size > PAYLOAD_LIMIT) problems.push(`${file} is ${Math.round(size / 1024)} KB (limit ${PAYLOAD_LIMIT / 1024} KB)`)
    if (LIST_PAGES.test(file) && readFileSync(path, 'utf8').includes('"body":'))
      problems.push(`${file} carries article bodies; select list fields (utils/content-fields.ts)`)
  } else if (ARTICLE_PAGE.test(file)) {
    const cover = readFileSync(path, 'utf8').match(/<img[^>]*class="wr-cover"[^>]*>/)?.[0]
    if (!cover) continue
    covers++
    const src = cover.match(/\ssrc="([^"]*)"/)?.[1] || ''
    if (!/^\/(_ipx|_vercel\/image)/.test(src)) problems.push(`${file} cover is not optimized: ${src}`)
  }
}

// The SSR payload already carries the snapshot. Loading the same data in a
// preloaded JS chunk makes both language versions download it a second time.
const snapshot = JSON.parse(readFileSync(join(output, 'radar/latest.json'), 'utf8'))
if (snapshot.generatedAt && snapshot.items?.length) {
  for (const page of ['signal', 'zh/signal']) {
    const html = readFileSync(join(output, page, 'index.html'), 'utf8')
    const payload = readFileSync(join(output, page, '_payload.json'), 'utf8')
    if (!payload.includes(snapshot.generatedAt)) problems.push(page + ' is missing its current snapshot')
    for (const file of readdirSync(join(output, '_nuxt'))) {
      if (!file.endsWith('.js') || !html.includes('/_nuxt/' + file)) continue
      const code = readFileSync(join(output, '_nuxt', file), 'utf8')
      if (code.includes(snapshot.generatedAt) && code.includes('deepReads'))
        problems.push(page + ' also loads the Radar snapshot in ' + file)
    }
  }
}

if (problems.length) {
  console.error(`Page weight check failed (${problems.length}):\n- ${problems.slice(0, 20).join('\n- ')}`)
  process.exit(1)
}
console.log(`Page weight check passed: ${payloads} payloads, ${covers} article covers.`)
