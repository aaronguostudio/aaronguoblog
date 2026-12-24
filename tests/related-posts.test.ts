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

  const tagged = (n: number, date: string, tags: string[], category = 'ai-native-systems') => {
    const base = post(n, date, [category])
    return { ...base, meta: { ...base.meta, tags } }
  }
  const titles = (items: ReturnType<typeof tagged>[], n: number, limit = 3) =>
    pickRelatedPosts(items, `/blogs/en/post-${n}`, 'en', limit).map((item) => item.title)

  it('puts an older post on the same topic ahead of newer same-category posts', () => {
    const items = [
      tagged(1, '2025-01-01', ['Cryptography'], 'business-strategy'),
      tagged(2, '2026-01-01', ['AI coding']),
      tagged(3, '2026-02-01', ['AI coding']),
      tagged(4, '2026-03-01', ['Cryptography']),
    ]
    expect(titles(items, 4)).toEqual(['Post 1', 'Post 3', 'Post 2'])
  })

  it('counts a rare shared topic above a common one, and a topic above a name', () => {
    const items = [
      tagged(1, '2026-01-01', ['Local AI']),
      tagged(2, '2026-01-02', ['Codex']),
      tagged(3, '2026-01-03', ['AI agents']),
      tagged(4, '2026-01-04', ['AI agents']),
      tagged(5, '2026-01-05', ['AI agents', 'Local AI', 'Codex']),
    ]
    expect(titles(items, 5, 4)).toEqual(['Post 1', 'Post 4', 'Post 3', 'Post 2'])
  })

  it('keeps every tagged post reachable from some other post', () => {
    const items = Array.from({ length: 12 }, (_, i) =>
      tagged(i + 1, `2026-01-${String(i + 1).padStart(2, '0')}`, ['AI agents']),
    )
    const linked = new Set(items.flatMap((_, i) => titles(items, i + 1)))
    expect(linked.size).toBe(items.length)
    for (let n = 1; n <= items.length; n++) {
      const own = titles(items, n)
      expect(own).toHaveLength(3)
      expect(new Set(own).size).toBe(3)
      expect(own).not.toContain(`Post ${n}`)
    }
  })
})
