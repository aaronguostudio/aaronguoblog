import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const root = join(__dirname, '..')
const vueFiles = (dir: string): string[] =>
  readdirSync(join(root, dir)).flatMap((name) => {
    const path = join(dir, name)
    if (statSync(join(root, path)).isDirectory()) return vueFiles(path)
    return name.endsWith('.vue') ? [path] : []
  })

// Nuxt Image reads `sizes` as `breakpoint:width` pairs (utils/index.js parseSizes). An entry
// without a breakpoint is measured against a 1px screen, so `100vw` there becomes a 1px image,
// and HTML syntax such as `(max-width: 700px) 70vw, 240px` collapses to its last width.
function sizesProblems(sizes: string): string[] {
  if (/[(),]/.test(sizes)) return ['uses HTML sizes syntax']
  return sizes
    .split(/\s+/)
    .filter(Boolean)
    .filter((entry) => !entry.includes(':') && !/^\d+px$/.test(entry))
    .map((entry) => `"${entry}" has no breakpoint`)
}

describe('NuxtImg sizes', () => {
  it('use breakpoint:width pairs', () => {
    const problems = [...vueFiles('components'), ...vueFiles('pages'), ...vueFiles('layouts')].flatMap(
      (file) =>
        [...readFileSync(join(root, file), 'utf8').matchAll(/<Nuxt(?:Img|Picture)\b[^>]*?\ssizes="([^"]*)"/g)].flatMap(
          (match) => sizesProblems(match[1]).map((problem) => `${file}: sizes="${match[1]}" ${problem}`),
        ),
    )
    expect(
      problems,
      'Write NuxtImg sizes as breakpoint pairs, e.g. sizes="xs:100vw md:768px". Only a fixed px width may go without a breakpoint.',
    ).toEqual([])
  })
})
