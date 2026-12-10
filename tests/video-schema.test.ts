import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import youtubeData from '../data/youtube.json'
import { VIDEOS_PER_CHANNEL, buildVideoCollectionSchema } from '../utils/video-schema'

const video = (id: string, publishedAt: string, extra = {}) => ({
  id,
  title: `Video ${id}`,
  description: `About ${id}`,
  thumbnail: `https://i.ytimg.com/vi/${id}/maxresdefault.jpg`,
  publishedAt,
  duration: 'PT4M2S',
  ...extra,
})

describe('buildVideoCollectionSchema', () => {
  it('lists each channel newest first, capped per channel, with YouTube watch and embed URLs', () => {
    const many = Array.from({ length: VIDEOS_PER_CHANNEL + 3 }, (_, i) =>
      video(`aaaaaaaaa${String(i).padStart(2, '0')}`, `2026-0${(i % 9) + 1}-01T00:00:00Z`),
    )
    const schema = buildVideoCollectionSchema({
      path: '/zh/videos?channel=drum',
      locale: 'zh',
      name: '视频',
      description: '频道',
      channels: [{ videos: many }, { videos: [video('bbbbbbbbbbb', '2026-12-01T00:00:00Z')] }],
    })
    expect(schema).toMatchObject({
      '@type': 'CollectionPage',
      url: 'https://www.aaronguo.com/zh/videos',
      inLanguage: 'zh-CN',
      mainEntity: { '@type': 'ItemList', numberOfItems: VIDEOS_PER_CHANNEL + 1 },
    })
    const items = (schema?.mainEntity as { itemListElement: Array<Record<string, any>> })
      .itemListElement
    const firstChannel = items.slice(0, VIDEOS_PER_CHANNEL).map((entry) => entry.item.uploadDate)
    expect(firstChannel).toEqual([...firstChannel].sort().reverse())
    expect(items.map((entry) => entry.position)).toEqual(items.map((_, i) => i + 1))
    expect(items.at(-1)?.item).toMatchObject({
      '@type': 'VideoObject',
      name: 'Video bbbbbbbbbbb',
      thumbnailUrl: 'https://i.ytimg.com/vi/bbbbbbbbbbb/maxresdefault.jpg',
      uploadDate: '2026-12-01T00:00:00Z',
      duration: 'PT4M2S',
      url: 'https://www.youtube.com/watch?v=bbbbbbbbbbb',
      embedUrl: 'https://www.youtube.com/embed/bbbbbbbbbbb',
    })
  })

  it('skips videos without the fields Google requires and returns null when none remain', () => {
    const schema = buildVideoCollectionSchema({
      path: '/videos',
      locale: 'en',
      name: 'Videos',
      description: 'd',
      channels: [
        {
          videos: [
            video('ccccccccccc', '2026-01-01T00:00:00Z', { thumbnail: '' }),
            video('not-an-id', '2026-01-01T00:00:00Z'),
            video('ddddddddddd', '', {}),
          ],
        },
      ],
    })
    expect(schema).toBeNull()
  })

  it('covers every channel in the site data and is attached to the videos page', () => {
    const channels = Object.values(youtubeData.channels)
    const schema = buildVideoCollectionSchema({
      path: '/videos',
      locale: 'en',
      name: 'Videos',
      description: 'd',
      channels,
    })
    const expected = channels.reduce(
      (sum, channel) => sum + Math.min(VIDEOS_PER_CHANNEL, channel.videos.length),
      0,
    )
    expect((schema?.mainEntity as { numberOfItems: number }).numberOfItems).toBe(expected)
    const page = readFileSync(join(process.cwd(), 'pages/videos.vue'), 'utf8')
    expect(page).toContain('buildVideoCollectionSchema(')
  })
})
