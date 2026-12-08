import { describe, expect, it } from 'vitest'
import { siteContentLink } from '../utils/site-link'

describe('links inside authored content', () => {
  it('opens links to either publication domain in the current copy of the site', () => {
    expect(siteContentLink('https://aaronguo.com/blogs/a?ref=note#image', 'en')).toBe('/blogs/a?ref=note#image')
    expect(siteContentLink('https://www.aaronguo.com/blogs/a', 'zh')).toBe('/zh/blogs/a')
    expect(siteContentLink('//www.aaronguo.com/zh/notes/a', 'zh')).toBe('/zh/notes/a')
  })

  it('preserves experiment deep links and leaves other origins and anchor links intact', () => {
    expect(siteContentLink('https://www.aaronguo.com/riemann/zeros-zh.html#fig-4', 'zh')).toBe('/riemann/zeros-zh.html#fig-4')
    for (const link of ['https://skills.aaronguo.com/guide', 'https://www.youtube.com/watch?v=42', '#example', 'mailto:me@example.com']) {
      expect(siteContentLink(link, 'zh')).toBe(link)
    }
  })
})
