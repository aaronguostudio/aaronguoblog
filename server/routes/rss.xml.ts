import { queryCollection } from '@nuxt/content/server'
import { Feed } from 'feed'
import { defineHandler } from 'nuxt/server'
import { seoData } from '../../data'
import {
  getRssPostDate,
  getRssPostUrl,
  isPublishedRssPost,
  type RssBlogPost,
} from '../../utils/rss'

const basePath = seoData.mySite

export default defineHandler(async (event) => {
  event.res.headers.set('content-type', 'application/rss+xml; charset=utf-8')

  // Get the locale from the URL or default to 'en'
  const { url } = event
  const locale = url.pathname.startsWith('/zh') ? 'zh' : 'en'

  // Query the appropriate collection based on locale
  const docs = await queryCollection(event, locale).limit(1000).all()
  const publishedDocs = (docs as RssBlogPost[])
    .filter(isPublishedRssPost)
    .sort((a, b) => getRssPostDate(b).getTime() - getRssPostDate(a).getTime())

  const archive = new URL(locale === 'zh' ? '/zh/blogs' : '/blogs', basePath).href
  const feed = new Feed({
    title: locale === 'zh' ? 'Aaron Guo · 写作' : 'Aaron Guo · Writing',
    description:
      locale === 'zh'
        ? '关于 AI 原生系统、做产品和公开创作的文章。'
        : 'Essays on AI-native systems, product work, and building in public.',
    id: archive,
    link: archive,
    feedLinks: { rss: new URL(url.pathname, basePath).href },
    updated: publishedDocs.length ? getRssPostDate(publishedDocs[0]) : undefined,
    language: locale,
    favicon: `${basePath}/favicon.ico`,
    copyright: 'MIT',
    author: {
      name: 'Aaron Guo',
      email: 'aaronguostudio@gmail.com',
      link: basePath,
    },
  })

  // Add the feed items
  publishedDocs.forEach((doc) => {
    const link = getRssPostUrl(doc.path, locale, basePath)

    feed.addItem({
      title: doc.title || '',
      id: link,
      link,
      description: doc.description,
      content: doc.description,
      date: getRssPostDate(doc),
    })
  })

  return feed.rss2()
})
