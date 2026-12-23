import { describe, expect, it } from 'vitest'
import youtube from '../data/youtube.json'
import { featuredVideo } from '../utils/featured-video'

const video = (id: string, publishedAt: string) => ({ id, publishedAt })
const channels = {
  a: { videos: [video('a-old', '2026-01-01T00:00:00Z')], shorts: [video('a-short', '2026-12-31T00:00:00Z')] },
  b: { videos: [video('b-new', '2026-06-01T00:00:00Z')], shorts: [] },
}

describe('the banner on /videos', () => {
  it('features AGI Next Year from the public catalog', () => {
    expect(featuredVideo(youtube.channels)?.title).toMatch(/^AGI Next Year \|/)
  })

  it('shows the chosen upload with its channel, even when others are newer', () => {
    expect(featuredVideo(channels, 'a-old')).toMatchObject({ id: 'a-old', channel: 'a' })
    expect(featuredVideo(channels, 'a-short')).toMatchObject({ id: 'a-short', channel: 'a' })
  })

  it('falls back to the newest full-length video when the choice has left the catalog', () => {
    expect(featuredVideo(channels, 'gone')).toMatchObject({ id: 'b-new', channel: 'b' })
  })
})
