import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { describe, expect, it } from 'vitest'

const root = join(__dirname, '..')
const vueFiles = (dir: string): string[] =>
  readdirSync(join(root, dir)).flatMap((name) => {
    const path = join(dir, name)
    if (statSync(join(root, path)).isDirectory()) return vueFiles(path)
    return name.endsWith('.vue') ? [path] : []
  })

describe('content queries in pages and components', () => {
  it('run inside useAsyncData so prerendered pages carry their results', () => {
    const bare = [...vueFiles('pages'), ...vueFiles('components'), ...vueFiles('layouts')].filter(
      (file) => /^(?:const|let|var)\s[^\n=]*=\s*await\s+queryCollection\(|^await\s+queryCollection\(/m.test(
        readFileSync(join(root, file), 'utf8'),
      ),
    )
    expect(
      bare.map((file) => relative(root, join(root, file))),
      'A bare queryCollection call runs again in the browser and downloads the SQLite engine. Wrap it in useAsyncData or pass the data in as a prop.',
    ).toEqual([])
  })
})
