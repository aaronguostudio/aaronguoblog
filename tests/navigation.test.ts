import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const root = process.cwd()

describe('main navigation', () => {
  it('uses the logo for Home and places Notes between Writing and Videos', () => {
    const header = readFileSync(join(root, 'components', 'main', 'header.vue'), 'utf8')

    expect(header).not.toContain("t('navigation.home')")
    expect(header.indexOf("path: '/blogs'")).toBeLessThan(header.indexOf("path: '/notes'"))
    expect(header.indexOf("path: '/notes'")).toBeLessThan(header.indexOf("path: '/videos'"))
  })

  it('keeps the homepage section order throughout the portfolio', () => {
    const header = readFileSync(join(root, 'components', 'main', 'header.vue'), 'utf8')
    const paths = [...header.matchAll(/path: '(\/[a-z]+)'/g)].map(match => match[1])
    expect(paths).toEqual(['/build','/blogs','/notes','/signal','/videos','/learn','/about'])
    expect(header).toContain(':to="localePath(item.path)"')
  })

  it('uses the compact navigation below the width needed for the full menu', () => {
    const header = readFileSync(join(root, 'components', 'main', 'header.vue'), 'utf8')

    expect(header).toContain('class="xl:hidden p-2 rounded-md hover:bg-secondary"')
    expect(header).toContain('class="hidden xl:flex items-center space-x-4 2xl:space-x-6"')
    expect(header).toContain('id="mobile-site-navigation" class="xl:hidden"')
    expect(header).not.toContain('class="hidden md:flex items-center space-x-6"')
  })

  it('includes the Aaron Skills website link in both menus and the footer', () => {
    const header = readFileSync(join(root, 'components', 'main', 'header.vue'), 'utf8')
    const footer = readFileSync(join(root, 'components', 'main', 'footer.vue'), 'utf8')
    const skillsLink = readFileSync(join(root, 'components', 'main', 'SkillsLink.vue'), 'utf8')

    expect(header.match(/data-desktop-nav[^>]*>([\s\S]*?)<\/nav>/)?.[1]).toContain('<MainSkillsLink')
    expect(header.match(/id="mobile-site-navigation"[^>]*>([\s\S]*?)<\/nav>/)?.[1]).toContain('<MainSkillsLink')
    expect(footer).toContain('<MainSkillsLink')
    expect(skillsLink).toContain('https://skills.aaronguo.com/')
    expect(skillsLink).toContain('target="_blank"')
    expect(skillsLink).toContain('rel="noopener noreferrer"')
    expect(skillsLink).toContain("t('navigation.opensInNewTab')")
  })

  it('keeps both Notes and Learn in the footer navigation', () => {
    const footer = readFileSync(join(root, 'components', 'main', 'footer.vue'), 'utf8')

    expect(footer).toContain("localePath('/notes')")
    expect(footer).toContain("localePath('/learn')")
  })
})
