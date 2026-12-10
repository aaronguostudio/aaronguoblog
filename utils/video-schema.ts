import { seoData } from '../data'

export const VIDEOS_JSONLD_KEY = 'videos-jsonld'
export const VIDEOS_PER_CHANNEL = 8

export type SchemaVideo = {
  id?: string
  title?: string
  description?: string
  thumbnail?: string
  publishedAt?: string
  duration?: string
}

export type VideoCollectionInput = {
  path: string
  locale: string
  name: string
  description: string
  channels: Array<{ videos?: SchemaVideo[] }>
  siteUrl?: string
}

const YOUTUBE_ID = /^[\w-]{11}$/

function clip(text: string, max = 300): string {
  const flat = text.replace(/\s+/g, ' ').trim()
  if (flat.length <= max) return flat
  const cut = flat.slice(0, max)
  return `${cut.slice(0, cut.lastIndexOf(' ') > max * 0.6 ? cut.lastIndexOf(' ') : max).trim()}…`
}

/**
 * The /videos page as a collection of each channel's newest full-length videos. Only the default
 * channel's list is in the prerendered HTML, so this is how crawlers and answer engines see the rest.
 */
export function buildVideoCollectionSchema(
  input: VideoCollectionInput,
): Record<string, unknown> | null {
  const siteUrl = input.siteUrl || seoData.mySite
  const url = new URL(input.path.split(/[?#]/)[0].replace(/\/+$/, '') || '/', siteUrl).href
  const videos = input.channels.flatMap((channel) =>
    (channel.videos || [])
      .filter(
        (video): video is Required<Pick<SchemaVideo, 'id' | 'title' | 'thumbnail' | 'publishedAt'>> &
          SchemaVideo =>
          YOUTUBE_ID.test(video.id || '') &&
          Boolean(video.title?.trim() && video.thumbnail && video.publishedAt),
      )
      .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
      .slice(0, VIDEOS_PER_CHANNEL),
  )
  if (!videos.length) return null

  const person = {
    '@type': 'Person',
    '@id': new URL('/about#person', siteUrl).href,
    name: 'Aaron Guo',
    url: new URL('/about', siteUrl).href,
  }
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    '@id': `${url}#page`,
    url,
    name: input.name,
    description: input.description,
    inLanguage: input.locale === 'zh' ? 'zh-CN' : 'en',
    author: person,
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: videos.length,
      itemListElement: videos.map((video, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        item: {
          '@type': 'VideoObject',
          name: video.title.trim(),
          description: clip(video.description || video.title),
          thumbnailUrl: video.thumbnail,
          uploadDate: video.publishedAt,
          ...(video.duration ? { duration: video.duration } : {}),
          url: `https://www.youtube.com/watch?v=${video.id}`,
          embedUrl: `https://www.youtube.com/embed/${video.id}`,
          author: { '@id': person['@id'] },
        },
      })),
    },
  }
}
