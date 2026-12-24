import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const root = process.cwd()
const read = (...path: string[]) => readFileSync(join(root, ...path), 'utf8')
const locale = (file: string) => JSON.parse(read('i18n', 'locales', file))

describe('main navigation', () => {
  it('uses the logo for Home and has no Notes link: notes live in Writing', () => {
    const header = read('components', 'main', 'header.vue')

    expect(header).not.toContain("t('navigation.home')")
    expect(header).not.toContain("path: '/notes'")
    expect(header).toContain("['categories', 'topics', 'playbooks', 'notes'].includes(section.value)")
  })

  it('keeps the homepage section order throughout the portfolio', () => {
    const header = read('components', 'main', 'header.vue')
    const paths = [...header.matchAll(/path: '(\/[a-z]+)'/g)].map((match) => match[1])
    expect(paths).toEqual(['/build', '/blogs', '/signal', '/videos', '/learn', '/about'])
    expect(header).toContain(':to="localePath(item.path)"')
  })

  it('names every section in Chinese, with one word for Build', () => {
    const zh = locale('zh-CN.json')
    expect([
      zh.portfolio.work,
      zh.navigation.blogs,
      zh.navigation.signal,
      zh.navigation.videos,
      zh.navigation.learn,
      zh.navigation.about,
    ]).toEqual(['作品', '文章', '信号', '视频', '学习', '关于'])
    expect(zh.navigation.build).toBe('作品')
  })

  it('writes the name in the Newsreader signature in the header', () => {
    const header = read('components', 'main', 'header.vue')
    const css = read('assets', 'css', 'portfolio.css')
    const config = read('nuxt.config.ts')

    expect(header).toContain('class="folio-signature"')
    expect(css).toMatch(/\.folio-signature \{[^}]*font-family: var\(--folio-serif\)/)
    expect(css).toContain("url('/fonts/newsreader-signature.woff2')")
    expect(config).not.toContain('fonts.googleapis.com')
  })

  it('moves the sound toggle out of the header', () => {
    const header = read('components', 'main', 'header.vue')
    expect(header).not.toContain('toggleSound')
    expect(header).not.toContain('videoSound')
  })

  it('uses the compact navigation below the width needed for the full menu', () => {
    const header = read('components', 'main', 'header.vue')
    const css = read('assets', 'css', 'portfolio.css')

    expect(header).toContain('aria-controls="mobile-site-navigation"')
    expect(header).toContain(':aria-expanded="isMobileMenuOpen"')
    expect(header).toContain('<nav data-desktop-nav')
    const wide = css.match(/@media \(min-width: 60rem\) \{([\s\S]*?)\n\}/)?.[1] ?? ''
    expect(wide).toContain('[data-menu-toggle]')
    expect(wide).toContain('#mobile-site-navigation')
    expect(wide).toMatch(/\[data-desktop-nav\] \{\s*display: flex;/)
  })

  it('includes the Aaron Skills website link in both menus and the footer', () => {
    const header = read('components', 'main', 'header.vue')
    const footer = read('components', 'main', 'footer.vue')
    const skillsLink = read('components', 'main', 'SkillsLink.vue')

    expect(header.match(/data-desktop-nav[^>]*>([\s\S]*?)<\/nav>/)?.[1]).toContain(
      '<MainSkillsLink',
    )
    expect(header.match(/id="mobile-site-navigation"[^>]*>([\s\S]*?)<\/nav>/)?.[1]).toContain(
      '<MainSkillsLink',
    )
    expect(footer).toContain('<MainSkillsLink')
    expect(skillsLink).toContain('https://skills.aaronguo.com/')
    expect(skillsLink).toContain('target="_blank"')
    expect(skillsLink).toContain('rel="noopener noreferrer"')
    expect(skillsLink).toContain("t('navigation.opensInNewTab')")
  })

  it('keeps both Notes and Learn in the footer navigation', () => {
    const footer = read('components', 'main', 'footer.vue')

    expect(footer).toContain("localePath('/notes')")
    expect(footer).toContain("localePath('/learn')")
  })
})
