import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const root = process.cwd()
const read = (...segments: string[]) => readFileSync(join(root, ...segments), 'utf8')

describe('editorial page themes', () => {
  it('lets the global color-mode preference control every route', () => {
    const app = read('app.vue')
    const layout = read('layouts', 'default.vue')
    const header = read('components', 'main', 'header.vue')

    expect(app).not.toContain('useNativeDarkPage')
    expect(layout).not.toContain('useNativeDarkPage')
    expect(header).not.toContain('useNativeDarkPage')
    expect(header).not.toContain('native-dark-header')
    expect(existsSync(join(root, 'composables', 'useNativeDarkPage.ts'))).toBe(false)
  })

  it('gives Signal semantic light and dark palettes without a forced dark root', () => {
    const page = read('pages', 'signal', 'index.vue')
    const styles = read('assets', 'css', 'folio-signal.css')
    const components = ['EditionFinding.vue', 'Pulse.vue', 'ResearchThreads.vue', 'Briefs.vue']
      .map((file) => read('components', 'signal', file))
      .join('\n')

    expect(page).toContain('<div class="signal-page">')
    expect(page).not.toContain('<div class="dark')
    expect(read('components', 'signal', 'ReadingDesk.vue')).not.toContain('site-header-glass')
    expect(styles).toContain('.signal-page {')
    expect(styles).toContain('var(--folio-bg)')
    expect(styles).toContain('var(--folio-ink)')
    expect(styles).toContain('var(--folio-highlight)')
    expect(components).not.toMatch(/(?:border|divide)-white/)
    expect(components).not.toContain('text-[#f8f1e4]')
  })

  it('connects all three About portraits to their work in the active locale', () => {
    const page = read('pages','about.vue')
    for (const path of ['/build','/blogs','/videos']) expect(page).toContain("'" + path + "'")
    expect(page).toContain('localePath(stage.path)')
    // Build, Think and Play sit side by side, each with its own heading, not behind a switcher.
    expect(page).toContain('v-for="(stage, index) in stages"')
    expect(page).toContain(":aria-labelledby=\"'about-' + stage.key + '-title'\"")
    expect(page).not.toContain('aria-pressed')
  })

  it('keeps About to one primary contact action and no duplicate sections', () => {
    const page = read('pages', 'about.vue')
    const en = JSON.parse(read('i18n', 'locales', 'en-US.json'))

    expect(page).not.toContain('about.ways')
    expect(page).toContain("t('about.now.title')")
    expect(page.match(/class="folio-button"/g)).toHaveLength(1)
    expect(page).toContain("'mailto:' + seoData.mailAddress")
    expect(page).toContain(':href="socialLinks.linkedinLink"')
    // Internal links never carry an arrow; the only ↗ marks the LinkedIn link.
    expect(page).not.toMatch(/↗|→/)
    expect(page.match(/<MainExternalMark/g)).toHaveLength(1)
    // Sentence-case labels, no all-caps eyebrows.
    for (const key of ['build', 'think', 'play']) {
      const label: string = en.about.stages[key].label
      expect(label).not.toBe(label.toUpperCase())
    }
    expect(page).not.toContain('humanFirst.eyebrow')
    expect(page).toContain('font-family: var(--folio-serif)')
  })

  it('lists Build projects without a contents nav, arrows on internal links or caps labels', () => {
    const page = read('pages', 'build.vue')
    const styles = page.slice(page.indexOf('<style'))

    expect(page).not.toContain('build.projectCount')
    expect(page).not.toMatch(/↗|→|heroicons:arrow-right|heroicons:arrow-up-right/)
    expect(page).not.toContain('uppercase')
    expect(page).not.toContain('font-mono')
    expect(page).not.toContain('project.mediaLabel')
    // One primary button, for the lead project's case study; everything else is a text link.
    expect(page.match(/class="folio-button"/g)).toHaveLength(1)
    expect(page).toContain('index < LEAD_COUNT && project.caseStudy')
    // Every outbound link opens in a new tab and carries the ↗ mark.
    const outbound = page.match(/<a\b[\s\S]*?<\/a>/g) ?? []
    expect(outbound.length).toBeGreaterThan(0)
    for (const link of outbound) {
      expect(link).toContain('target="_blank"')
      expect(link).toContain('<MainExternalMark')
    }
    // Tech is plain text, not a dotted chip row.
    expect(styles).not.toContain("content: '·'")
    expect(page).toContain("tech.join(locale.value === 'zh' ? '、' : ', ')")
    expect(styles).toContain('aspect-ratio: 16 / 10')
  })

  it('keeps article thumbnails in color on a theme-aware archive', () => {
    const card = read('components','archive','card.vue')
    const style = read('assets','css','folio-writing.css')
    expect(card).toContain(':src="image"')
    expect(style).toContain('var(--folio-rule)')
    expect(style).not.toContain('grayscale')
  })

  it('keeps the Videos premiere separate from the channel library', () => {
    const page = read('pages', 'videos.vue')
    const fetcher = read('scripts', 'fetch-youtube-data.js')

    expect(page).toContain("await useFetch('/api/latest-ai-brief')")
    expect(page).toContain(':href="getVideoUrl(premiere.id)"')
    expect(page).toContain('@click="selectChannel(channel.id)"')
    expect(page).toContain('activeChannel.value.library?.[currentFormat.value]')
    expect(page).toContain('v-for="video in visibleVideos"')
    expect(page).toContain('@click="showMore"')
    expect(page).toContain(':href="activeChannel.url"')
    expect(page).toContain('var(--folio-ink)')
    expect(fetcher).toContain("['maxres', 'standard', 'high', 'medium', 'default']")
    expect(fetcher).toContain("'snippet,contentDetails,statistics,status'")
  })

  it('gives Signal disclosure rows stable gutters and icon-only controls', () => {
    const threads = read('components', 'signal', 'ResearchThreads.vue')
    const briefs = read('components', 'signal', 'Briefs.vue')
    const pulse = read('components', 'signal', 'Pulse.vue')
    const signalPage = read('pages', 'signal', 'index.vue')

    expect(threads).toContain('signal-disclosure')
    expect(briefs).toContain('signal-disclosure')
    expect(threads).toContain('aria-expanded')
    expect(briefs).toContain('aria-expanded')
    expect(pulse).toContain('sig-row')
    expect(signalPage).toContain('sig-row')
  })
})
