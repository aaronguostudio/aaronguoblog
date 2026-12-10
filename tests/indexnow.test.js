import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { test } from 'vitest'
import {
  buildPayload,
  buildUrlList,
  collectUrls,
  findKey,
  isPublicFrontmatter,
  parseNameStatus,
  urlsForPath,
} from '../scripts/discovery/indexnow.mjs'

const ORIGIN = 'https://www.aaronguo.com'

test('maps each content kind to its public URL and list page', () => {
  assert.deepEqual(urlsForPath('content/blogs/en/48.qwen4-macbook.md'), {
    kind: 'blogs',
    urls: ['/blogs/qwen4-macbook'],
    listPages: ['/blogs'],
  })
  assert.deepEqual(urlsForPath('content/blogs/zh/48.qwen4-macbook.md'), {
    kind: 'blogs',
    urls: ['/zh/blogs/qwen4-macbook'],
    listPages: ['/zh/blogs'],
  })
  assert.deepEqual(urlsForPath('content/notes/en/slow-iteration.md'), {
    kind: 'notes',
    urls: ['/notes/slow-iteration'],
    listPages: ['/notes'],
  })
  assert.deepEqual(urlsForPath('content/notes/zh/slow-iteration.md'), {
    kind: 'notes',
    urls: ['/zh/notes/slow-iteration'],
    listPages: ['/zh/notes'],
  })
  assert.deepEqual(urlsForPath('content/learn/en/idempotency.md'), {
    kind: 'learn',
    urls: ['/learn/idempotency'],
    listPages: ['/learn'],
  })
  assert.deepEqual(urlsForPath('content/learn/zh/idempotency.md'), {
    kind: 'learn',
    urls: ['/zh/learn/idempotency'],
    listPages: ['/zh/learn'],
  })
  assert.deepEqual(urlsForPath('data/signal/editions/2026-12-04.json'), {
    kind: 'signal',
    urls: ['/signal/editions/2026-12-04', '/zh/signal/editions/2026-12-04'],
    listPages: ['/signal/editions', '/zh/signal/editions'],
  })
  assert.deepEqual(urlsForPath('public/riemann/zeros.html'), {
    kind: 'html',
    urls: ['/riemann/zeros.html'],
    listPages: [],
  })
})

test('ignores paths that are not public content', () => {
  for (const rel of [
    'content/notes/README.md',
    'content/projects/en/vinci.md',
    'data/signal/editions.ts',
    'pages/about.vue',
    'public/llms.txt',
    'public/downloads/openai-dot-production-receipt.txt',
    'README.md',
  ]) {
    assert.equal(urlsForPath(rel), null, rel)
  }
})

test('excludes unpublished and draft files and accepts published ones', () => {
  assert.equal(isPublicFrontmatter('---\npublished: false\n---\nbody'), false)
  assert.equal(isPublicFrontmatter('---\npublished: true\ndraft: true\n---\nbody'), false)
  assert.equal(isPublicFrontmatter('---\npublished: "false"\n---\nbody'), false)
  assert.equal(isPublicFrontmatter('---\npublished: true\n---\nbody'), true)
  assert.equal(isPublicFrontmatter('---\npublished: true\ndraft: false\n---\nbody'), true)
  assert.equal(isPublicFrontmatter('---\ndate: 2026-01-01\n---\nbody'), true)
  assert.equal(isPublicFrontmatter(null), false)
})

test('parses rename entries with the old path before the new path', () => {
  assert.deepEqual(
    parseNameStatus(
      'M\0app.vue\0R100\0content/notes/en/a.md\0content/notes/en/b.md\0D\0gone.md\0',
    ),
    [
      { status: 'M', path: 'app.vue' },
      { status: 'R', oldPath: 'content/notes/en/a.md', newPath: 'content/notes/en/b.md' },
      { status: 'D', path: 'gone.md' },
    ],
  )
})

test('submits a deleted public page as removed, read at the old commit, with its list page', () => {
  const affected = collectUrls(
    [
      { status: 'D', path: 'content/blogs/zh/5.old-post.md' },
      { status: 'D', path: 'content/notes/en/never-public.md' },
    ],
    {
      from: 'old',
      to: 'new',
      // A deleted file exists only at the old commit.
      readFileAt: (sha, relPath) => {
        if (sha !== 'old') return null
        return relPath.endsWith('never-public.md')
          ? '---\npublished: false\n---\nbody'
          : '---\npublished: true\n---\nbody'
      },
    },
  )
  assert.deepEqual(
    affected.sort((a, b) => a.url.localeCompare(b.url)),
    [
      { url: `${ORIGIN}/zh/blogs`, removed: false },
      { url: `${ORIGIN}/zh/blogs/old-post`, removed: true },
    ],
  )
})

test('builds the payload shape and enforces the 10,000 URL cap', () => {
  const key = 'a'.repeat(32)
  const payload = buildPayload({
    host: 'www.aaronguo.com',
    key,
    keyLocation: `https://www.aaronguo.com/${key}.txt`,
    urls: ['https://www.aaronguo.com/blogs/hello'],
  })
  assert.deepEqual(payload, {
    host: 'www.aaronguo.com',
    key,
    keyLocation: `https://www.aaronguo.com/${key}.txt`,
    urlList: ['https://www.aaronguo.com/blogs/hello'],
  })

  const many = Array.from({ length: 10000 }, (_, i) => `https://www.aaronguo.com/u/${i}`)
  assert.equal(
    buildPayload({ key, keyLocation: `https://www.aaronguo.com/${key}.txt`, urls: many }).urlList
      .length,
    10000,
  )
  assert.throws(
    () =>
      buildPayload({
        key,
        keyLocation: `https://www.aaronguo.com/${key}.txt`,
        urls: [...many, 'https://www.aaronguo.com/one-more'],
      }),
    /at most 10000/,
  )
})

test('finds the single key file among other txt files', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'indexnow-key-'))
  try {
    writeFileSync(path.join(dir, 'llms.txt'), 'not a key')
    mkdirSync(path.join(dir, 'downloads'), { recursive: true })
    writeFileSync(path.join(dir, 'downloads', 'receipt.txt'), 'not a key')
    const key = '0f9706d86b7353d66ea7a59c67684a4e'
    writeFileSync(path.join(dir, `${key}.txt`), key)
    assert.deepEqual(findKey(dir), { key, keyLocation: `${ORIGIN}/${key}.txt` })
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('collects added, modified, deleted and renamed public URLs from git', () => {
  const cwd = mkdtempSync(path.join(tmpdir(), 'indexnow-repo-'))
  const git = (...args) =>
    execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim()
  try {
    git('init', '-q')
    const baseFiles = {
      'content/blogs/en/1.hello.md': '---\npublished: true\n---\nhello',
      'content/blogs/en/2.draft.md': '---\npublished: true\ndraft: true\n---\ndraft',
      'content/blogs/en/3.gone.md': '---\npublished: true\n---\ngone',
      'content/notes/en/keep.md': '---\npublished: true\n---\nkeep',
    }
    for (const [file, body] of Object.entries(baseFiles)) {
      mkdirSync(path.dirname(path.join(cwd, file)), { recursive: true })
      writeFileSync(path.join(cwd, file), body)
    }
    git('add', '--all')
    git(
      '-c',
      'user.name=Fixture',
      '-c',
      'user.email=fixture@example.test',
      '-c',
      `core.hooksPath=${path.join(cwd, '.no-hooks')}`,
      'commit',
      '-qm',
      'base',
    )
    const base = git('rev-parse', 'HEAD')

    writeFileSync(path.join(cwd, 'content/blogs/en/1.hello.md'), '---\npublished: true\n---\nedited')
    git('rm', '-q', 'content/blogs/en/2.draft.md')
    git('rm', '-q', 'content/blogs/en/3.gone.md')
    git('mv', 'content/notes/en/keep.md', 'content/notes/en/kept.md')
    writeFileSync(path.join(cwd, 'content/blogs/en/4.new.md'), '---\npublished: true\n---\nnew')
    git('add', '--all')
    git(
      '-c',
      'user.name=Fixture',
      '-c',
      'user.email=fixture@example.test',
      '-c',
      `core.hooksPath=${path.join(cwd, '.no-hooks')}`,
      'commit',
      '-qm',
      'to',
    )
    const to = git('rev-parse', 'HEAD')

    const affected = buildUrlList({
      from: base,
      to,
      runGit: (...args) =>
        execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }),
    })

    const urls = affected.map((entry) => entry.url).sort()
    assert.deepEqual(urls, [
      `${ORIGIN}/blogs`,
      `${ORIGIN}/blogs/gone`,
      `${ORIGIN}/blogs/hello`,
      `${ORIGIN}/blogs/new`,
      `${ORIGIN}/notes`,
      `${ORIGIN}/notes/keep`,
      `${ORIGIN}/notes/kept`,
    ])

    const removed = new Set(affected.filter((entry) => entry.removed).map((entry) => entry.url))
    assert.deepEqual([...removed].sort(), [`${ORIGIN}/blogs/gone`, `${ORIGIN}/notes/keep`])
  } finally {
    rmSync(cwd, { recursive: true, force: true })
  }
})
