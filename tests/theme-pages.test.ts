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
    expect(page).toContain('aria-pressed')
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
