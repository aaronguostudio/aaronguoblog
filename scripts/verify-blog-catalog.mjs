import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { blogTagKeys } from '../utils/blog-topics.ts'

const root = process.cwd()
const archivePage = readFileSync(join(root, 'pages', 'blogs', 'index.vue'), 'utf8')
const locales = ['en', 'zh']

function publishedPostNames(locale) {
  const directory = join(root, 'content', 'blogs', locale)
  return readdirSync(directory)
    .filter((name) => name.endsWith('.md'))
    .filter((name) => /^\d+\./.test(name))
    .filter((name) => /^published:\s*true\s*$/m.test(readFileSync(join(directory, name), 'utf8')))
    .sort()
}

const postsByLocale = Object.fromEntries(
  locales.map((locale) => [locale, publishedPostNames(locale)]),
)
const [englishPosts, chinesePosts] = locales.map((locale) => postsByLocale[locale])
const chineseOnly = chinesePosts.filter((name) => !englishPosts.includes(name))
const englishOnly = englishPosts.filter((name) => !chinesePosts.includes(name))

if (englishOnly.length || chineseOnly.length) {
  throw new Error(
    `Published blog translations are out of sync. English-only: ${englishOnly.join(', ') || 'none'}; Chinese-only: ${chineseOnly.join(', ') || 'none'}.`,
  )
}

const limitMatch = archivePage.match(/const BLOG_ARCHIVE_QUERY_LIMIT = (\d+)/)
if (!limitMatch) {
  throw new Error(
    'Blog archive must declare BLOG_ARCHIVE_QUERY_LIMIT for a complete catalog query.',
  )
}

const queryLimit = Number(limitMatch[1])
if (queryLimit < englishPosts.length) {
  throw new Error(
    `Blog archive query limit (${queryLimit}) is below the published catalog (${englishPosts.length}). Increase the limit before publishing.`,
  )
}

// Each language's archive queries only its own collection, with list fields only.
const archiveQuery = 'queryCollection(blogCollection).select(...BLOG_LIST_FIELDS).limit(BLOG_ARCHIVE_QUERY_LIMIT).all()'
if (!archivePage.includes('blogCollectionFor(locale.value)') || !archivePage.includes(archiveQuery)) {
  throw new Error(`Blog archive must query the reader's collection with ${archiveQuery}.`)
}

// Shared topics drive "Keep reading". Missing ones weaken the suggestions but never block a post.
function topicsOf(locale, name) {
  const source = readFileSync(join(root, 'content', 'blogs', locale, name), 'utf8')
  const list = /^tags:\s*\[(.*)\]\s*$/m.exec(source)?.[1] || ''
  const tags = [...list.matchAll(/'([^']*)'|"([^"]*)"|([^,'"]+)/g)]
    .map(([, single, double, bare]) => (single ?? double ?? bare).trim())
  return [...blogTagKeys(tags).topics].sort()
}

for (const name of englishPosts) {
  const [english, chinese] = locales.map((locale) => topicsOf(locale, name))
  if (!english.length || !chinese.length) {
    console.warn(`Warning: ${name} has no shared topic in its tags; see utils/blog-topics.ts.`)
  } else if (english.join() !== chinese.join()) {
    console.warn(`Warning: ${name} has different topics in English (${english}) and Chinese (${chinese}).`)
  }
}

console.log(
  `Blog catalog verified: ${englishPosts.length} published EN/ZH pairs; archive query limit ${queryLimit}.`,
)
