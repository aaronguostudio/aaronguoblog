import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const read = (path: string) => readFileSync(new URL('../' + path, import.meta.url), 'utf8')

describe('YouTube stills', () => {
  // Some networks and browser extensions block i.ytimg.com, which left the video list blank.
  it.each([
    ['pages/videos.vue', 'video.thumbnail'],
    ['pages/videos.vue', 'premiere.thumbnail'],
    ['components/signal/EditionVideo.vue', "'https://i.ytimg.com"],
    ['components/content/YoutubeEmbed.vue', 'thumbnail'],
  ])('%s serves %s through the image optimizer', (file, source) => {
    const source_ = source.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    expect(read(file)).toMatch(new RegExp(`<NuxtImg\\s[^>]*:src="${source_}`))
    expect(read(file)).not.toMatch(new RegExp(`<img\\s[^>]*:src="${source_}`))
    expect(read(file)).not.toContain('vi_webp')
  })

  it('allows the optimizer to fetch them', () => {
    expect(read('nuxt.config.ts')).toContain("domains: ['i.ytimg.com']")
  })
})
