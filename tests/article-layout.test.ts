import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const read = (...path: string[]) => readFileSync(join(process.cwd(), ...path), 'utf8')

describe('essay layout', () => {
  it('keeps the contents in the margin column, under the date and links', () => {
    const page = read('pages', 'blogs', '[blog].vue')
    const header = page.slice(page.indexOf('<BlogHeader'), page.indexOf('</BlogHeader>'))
    expect(header).toMatch(/<aside class="wr-rail">\s*<BlogToc/)
    expect(read('components', 'blog', 'Header.vue')).toMatch(/<BlogMediaLinks[^>]*\/>\s*<slot \/>/)
  })

  it('gives the title, cover, text and figures one column with the same edges', () => {
    const css = read('assets', 'css', 'folio-writing.css')
    const essay = css.slice(css.indexOf('.wr-article {'))
    expect(essay).not.toMatch(/margin-left:\s*-/)
    expect(essay).not.toMatch(/width:\s*calc\(100% \+/)
    for (const area of ['1 / 2', '2 / 2', '3 / 2']) expect(essay).toContain(`grid-area: ${area};`)
  })

  it('leaves scroll anchoring to the essay, so contents links land while images load', () => {
    const css = read('assets', 'css', 'folio-writing.css')
    const column = css.match(/\.wr-head-margin \{[^}]*grid-area: 1 \/ 1 \/ 4 \/ 2;[^}]*\}/)?.[0]
    expect(column).toContain('overflow-anchor: none;')
  })
})
