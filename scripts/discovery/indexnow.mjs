#!/usr/bin/env node
// Build and submit an IndexNow payload for the public URLs changed between two commits.
// Node built-ins and git only; no third-party dependencies.
import { execFileSync } from 'node:child_process'
import { readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'

const ORIGIN = 'https://www.aaronguo.com'
const HOST = 'www.aaronguo.com'
const INDEXNOW_ENDPOINT = 'https://api.indexnow.org/indexnow'
const MAX_URLS = 10000

const REPO_ROOT = fileURLToPath(new URL('../../', import.meta.url))
const PUBLIC_DIR = path.join(REPO_ROOT, 'public')

const git = (...args) =>
  execFileSync('git', args, { cwd: REPO_ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

const BLOG_RE = /^content\/blogs\/(en|zh)\/\d+\.(.+)\.md$/
const NOTE_RE = /^content\/notes\/(en|zh)\/(.+)\.md$/
const LEARN_RE = /^content\/learn\/(en|zh)\/(.+)\.md$/
const SIGNAL_RE = /^data\/signal\/editions\/(\d{4}-\d{2}-\d{2})\..+$/
const HTML_RE = /^public\/(.+\.html)$/

// Content kinds whose markdown frontmatter decides whether the file is public.
const PUBLISH_CHECKED = new Set(['blogs', 'notes', 'learn'])

/**
 * Map a repository-relative path to the public URLs (and list pages) it backs.
 * Returns null when the path does not back a public page.
 */
export function urlsForPath(relPath) {
  let match
  if ((match = BLOG_RE.exec(relPath))) {
    const prefix = match[1] === 'zh' ? '/zh' : ''
    return { kind: 'blogs', urls: [`${prefix}/blogs/${match[2]}`], listPages: [`${prefix}/blogs`] }
  }
  if ((match = NOTE_RE.exec(relPath))) {
    const prefix = match[1] === 'zh' ? '/zh' : ''
    return { kind: 'notes', urls: [`${prefix}/notes/${match[2]}`], listPages: [`${prefix}/notes`] }
  }
  if ((match = LEARN_RE.exec(relPath))) {
    const prefix = match[1] === 'zh' ? '/zh' : ''
    return { kind: 'learn', urls: [`${prefix}/learn/${match[2]}`], listPages: [`${prefix}/learn`] }
  }
  if ((match = SIGNAL_RE.exec(relPath))) {
    return {
      kind: 'signal',
      urls: [`/signal/editions/${match[1]}`, `/zh/signal/editions/${match[1]}`],
      listPages: ['/signal/editions', '/zh/signal/editions'],
    }
  }
  if ((match = HTML_RE.exec(relPath))) {
    return { kind: 'html', urls: [`/${match[1]}`], listPages: [] }
  }
  return null
}

/**
 * A markdown file is public unless its frontmatter says `published: false` or `draft: true`.
 */
export function isPublicFrontmatter(content) {
  if (typeof content !== 'string' || content === '') return false
  const block = /^---\r?\n([\s\S]*?)\r?\n---/.exec(content)
  if (!block) return true
  const frontmatter = block[1]
  const publishedFalse = /^\s*published\s*:\s*(['"]?)false\1\s*$/m.test(frontmatter)
  const draftTrue = /^\s*draft\s*:\s*(['"]?)true\1\s*$/m.test(frontmatter)
  return !publishedFalse && !draftTrue
}

/**
 * Parse the NUL-terminated output of `git diff --name-status --find-renames -z`.
 * Rename entries list the old path then the new path.
 */
export function parseNameStatus(raw) {
  const entries = []
  const tokens = raw.split('\0')
  let i = 0
  while (i < tokens.length) {
    const token = tokens[i]
    if (token === '') {
      i += 1
      continue
    }
    if (token[0] === 'R') {
      entries.push({ status: 'R', oldPath: tokens[i + 1], newPath: tokens[i + 2] })
      i += 3
    } else {
      entries.push({ status: token, path: tokens[i + 1] })
      i += 2
    }
  }
  return entries
}

/**
 * Turn parsed change entries into a deduplicated list of { url, removed } records.
 * Added/modified/deleted/renamed pages are all included; a published page's list
 * page is added whenever a page is added or deleted. Unpublished and draft files
 * are never submitted.
 */
export function collectUrls(changes, { from, to, readFileAt }) {
  const byUrl = new Map()
  const add = (url, removed) => {
    const existing = byUrl.get(url)
    if (existing === undefined) byUrl.set(url, removed)
    else if (existing && !removed) byUrl.set(url, false)
  }
  const handle = (relPath, { removed, sha, listPage }) => {
    const mapped = urlsForPath(relPath)
    if (!mapped) return
    if (PUBLISH_CHECKED.has(mapped.kind)) {
      const content = readFileAt(sha, relPath)
      if (!isPublicFrontmatter(content)) return
    }
    for (const url of mapped.urls) add(ORIGIN + url, removed)
    if (listPage) for (const list of mapped.listPages) add(ORIGIN + list, false)
  }
  for (const change of changes) {
    if (change.status === 'R') {
      handle(change.oldPath, { removed: true, sha: from, listPage: true })
      handle(change.newPath, { removed: false, sha: to, listPage: true })
    } else if (change.status === 'A') {
      handle(change.path, { removed: false, sha: to, listPage: true })
    } else if (change.status === 'M') {
      handle(change.path, { removed: false, sha: to, listPage: false })
    } else if (change.status === 'D') {
      handle(change.path, { removed: true, sha: from, listPage: true })
    }
  }
  return [...byUrl.entries()].map(([url, removed]) => ({ url, removed }))
}

/**
 * Diff two commits and map the changed paths to public URLs.
 * `runGit` is injectable so tests can point at a temporary repository.
 */
export function buildUrlList({ from, to, runGit = git }) {
  const readFileAt = (sha, relPath) => {
    try {
      return runGit('show', `${sha}:${relPath}`)
    } catch {
      return null
    }
  }
  const raw = runGit('diff', '--name-status', '--find-renames', '-z', from, to, '--')
  return collectUrls(parseNameStatus(raw), { from, to, readFileAt })
}

/**
 * Locate the single IndexNow key file (a 32-hex-char `.txt` whose content is the key).
 */
export function findKey(publicDir = PUBLIC_DIR) {
  const names = readdirSync(publicDir).filter((name) => /^[0-9a-f]{32}\.txt$/.test(name))
  if (names.length !== 1) {
    throw new Error(`Expected exactly one IndexNow key file in ${publicDir}; found ${names.length}`)
  }
  const name = names[0]
  const key = name.slice(0, -4)
  const content = readFileSync(path.join(publicDir, name), 'utf8').trim()
  if (content !== key) {
    throw new Error(`IndexNow key file ${name} must contain exactly its own key`)
  }
  return { key, keyLocation: `${ORIGIN}/${name}` }
}

export function buildPayload({ host = HOST, key, keyLocation, urls }) {
  if (urls.length > MAX_URLS) {
    throw new Error(`IndexNow accepts at most ${MAX_URLS} URLs per request; got ${urls.length}`)
  }
  return { host, key, keyLocation, urlList: urls }
}

async function retryUntil(fn, waitSeconds, failureMessage) {
  const deadline = Date.now() + waitSeconds * 1000
  let lastError
  while (true) {
    try {
      return await fn()
    } catch (error) {
      lastError = error
    }
    if (Date.now() >= deadline) break
    await sleep(1000)
  }
  throw new Error(`${failureMessage}: ${lastError?.message ?? lastError}`)
}

async function verifyKey(keyLocation, key, waitSeconds) {
  await retryUntil(
    async () => {
      const res = await fetch(keyLocation, { redirect: 'manual', signal: AbortSignal.timeout(30000) })
      if (res.status !== 200) throw new Error(`HTTP ${res.status}`)
      const text = (await res.text()).trim()
      if (text !== key) throw new Error('key file content does not match the key')
    },
    waitSeconds,
    `IndexNow key check at ${keyLocation} failed`,
  )
}

async function verifyLiveUrls(urls, removed, waitSeconds) {
  const live = urls.filter((url) => !removed.has(url))
  await retryUntil(
    async () => {
      for (const url of live) {
        const res = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(30000) })
        if (res.status !== 200) throw new Error(`${url} returned HTTP ${res.status}`)
      }
    },
    waitSeconds,
    'changed URL verification failed',
  )
}

async function submitToIndexNow(payload) {
  const res = await fetch(INDEXNOW_ENDPOINT, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(payload),
    redirect: 'manual',
    signal: AbortSignal.timeout(30000),
  })
  const body = await res.text()
  if (res.status !== 200 && res.status !== 202) {
    throw new Error(`IndexNow submission failed: HTTP ${res.status}\n${body}`)
  }
  return res.status
}

async function main() {
  const { values } = parseArgs({
    options: {
      from: { type: 'string' },
      to: { type: 'string' },
      submit: { type: 'boolean', default: false },
      wait: { type: 'string', default: '0' },
    },
  })
  if (!values.from || !values.to) {
    console.error(
      'Usage: node scripts/discovery/indexnow.mjs --from <sha> --to <sha> [--submit] [--wait <seconds>]',
    )
    process.exitCode = 2
    return
  }
  const waitSeconds = Number(values.wait) || 0

  const { key, keyLocation } = findKey()
  const affected = buildUrlList({ from: values.from, to: values.to })
  const removed = new Set(affected.filter((entry) => entry.removed).map((entry) => entry.url))
  const urls = [...new Set(affected.map((entry) => entry.url))].sort()
  const payload = buildPayload({ key, keyLocation, urls })

  if (!values.submit) {
    console.log(JSON.stringify(payload, null, 2))
    return
  }

  if (urls.length === 0) {
    console.log('No public URLs changed since the previous production deploy; nothing to submit.')
    return
  }

  await verifyKey(keyLocation, key, waitSeconds)
  await verifyLiveUrls(urls, removed, waitSeconds)
  const status = await submitToIndexNow(payload)
  console.log(`IndexNow submission accepted (HTTP ${status})`)
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])
if (isMain) {
  main().catch((error) => {
    console.error(error?.message ?? error)
    process.exit(1)
  })
}
