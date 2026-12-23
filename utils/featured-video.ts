/** The film Aaron chose for the banner on /videos. Change the ID to feature another upload. */
export const FEATURED_VIDEO_ID = 'xiFkuNnbesc'

interface FeaturedCandidate {
  id: string
  publishedAt: string
}

/**
 * The chosen video with the key of its channel. Each library keeps only the newest 50 uploads,
 * so once the choice drops out of the catalog the newest full-length video takes its place.
 */
export function featuredVideo<T extends FeaturedCandidate>(
  channels: Record<string, { videos: T[]; shorts: T[] }>,
  id = FEATURED_VIDEO_ID,
): (T & { channel: string }) | undefined {
  const inChannels = (format: 'videos' | 'shorts') =>
    Object.entries(channels).flatMap(([channel, library]) =>
      library[format].map((video) => ({ ...video, channel })),
    )
  const videos = inChannels('videos')
  return (
    [...videos, ...inChannels('shorts')].find((video) => video.id === id) ??
    videos.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))[0]
  )
}
