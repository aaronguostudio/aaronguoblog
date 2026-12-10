import { describe, expect, it } from 'vitest'
import { blogPageUrl, pickRelatedPosts } from '../utils/related-posts'

const post = (n: number, date: string, categories: string[], published = true) => ({
  id: `en/blogs/en/${n}.post-${n}.md`,
  path: `/blogs/en/post-${n}`,
  title: `Post ${n}`,
  description: `About ${n}`,
  meta: { date, categories, published },
})

describe('pickRelatedPosts', () => {
  const posts = [
    post(1, '2026-01-01', ['product-execution']),
    post(2, '2026-02-01', ['ai-native-systems']),
    post(3, '2026-03-01', ['ai-native-systems']),
    post(4, '2026-04-01', ['business-strategy']),
    post(5, '2026-05-01', ['ai-native-systems'], false),
    post(6, '2026-06-01', ['ai-native-systems']),
  ]

  it('offers same-category posts first, newest first, then the newest others', () => {
    const related = pickRelatedPosts(posts, '/blogs/en/post-6', 'en')
    expect(related.map((item) => item.title)).toEqual(['Post 3', 'Post 2', 'Post 4'])
  })

  it('never offers the current post or an unpublished one', () => {
    const related = pickRelatedPosts(posts, '/blogs/en/post-3', 'en', 10)
    const titles = related.map((item) => item.title)
    expect(titles).not.toContain('Post 3')
    expect(titles).not.toContain('Post 5')
    expect(titles).toEqual(['Post 6', 'Post 2', 'Post 4', 'Post 1'])
  })

  it('links to the page URL of the reader’s language', () => {
    expect(blogPageUrl('/blogs/zh/qwen4-macbook', 'zh')).toBe('/zh/blogs/qwen4-macbook')
    expect(blogPageUrl('/blogs/en/qwen4-macbook', 'en')).toBe('/blogs/qwen4-macbook')
    expect(pickRelatedPosts(posts, '/blogs/en/post-1', 'en', 1)[0].path).toBe('/blogs/post-6')
  })
})
