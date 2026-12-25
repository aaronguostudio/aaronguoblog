import { readdirSync, readFileSync } from 'node:fs'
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

describe('Site images', () => {
  // A plain <img> sends the original file. These are small, already sized, animated or external.
  const plain = {
    'components/content/ProseImg.vue': 1, // animated images
    'components/main/ReelPanel.vue': 1, // reel posters, stored at display size
    'components/main/header.vue': 1, // 24px logo
    'components/main/hero.vue': 2, // 16px and 20px icons
    'components/signal/EvidenceThumbnail.vue': 1, // source pictures on other sites
    'pages/build.vue': 1, // full-size lightbox
    'pages/vinci.vue': 1, // 28px avatar
  }

  it('uses NuxtImg everywhere else', () => {
    const found: Record<string, number> = {}
    for (const folder of ['components', 'pages', 'layouts']) {
      for (const name of readdirSync(new URL('../' + folder, import.meta.url), {
        recursive: true,
      }) as string[]) {
        const file = folder + '/' + name
        if (!file.endsWith('.vue') || file.startsWith('components/OgImage/')) continue
        const count = read(file).match(/<img\b/g)?.length
        if (count) found[file] = count
      }
    }
    expect(found).toEqual(plain)
  })
})
