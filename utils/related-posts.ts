import { sortBlogPosts } from './blog-order'
import { getBlogCategories } from './blog-taxonomy'

export interface RelatedPostSource {
  id: string
  path: string
  title?: string
  description?: string
  meta?: Record<string, unknown>
}

export interface RelatedPost {
  path: string
  title: string
  description: string
  date: string
}

type CategoryInput = Parameters<typeof getBlogCategories>[0]

function categoriesOf(source?: RelatedPostSource): string[] {
  return getBlogCategories((source?.meta || {}) as CategoryInput)
}

/** Turns a content path such as /blogs/zh/slug into the page URL /zh/blogs/slug. */
export function blogPageUrl(contentPath: string, locale: string): string {
  const slug = contentPath.replace(/^\/blogs\/(en|zh)\//, '')
  return locale === 'zh' ? `/zh/blogs/${slug}` : `/blogs/${slug}`
}

/**
 * Up to `limit` published posts to read next: posts sharing a category with the
 * current one come first, then the newest others. Both groups are newest first.
 */
export function pickRelatedPosts(
  posts: RelatedPostSource[],
  currentPath: string,
  locale: string,
  limit = 3,
): RelatedPost[] {
  const current = posts.find((post) => post.path === currentPath)
  const currentCategories = new Set(categoriesOf(current))
  const candidates = sortBlogPosts(
    posts
      .filter((post) => post.path !== currentPath && post.meta?.published === true)
      .map((post) => ({ post, date: String(post.meta?.date || ''), sourceId: post.id })),
  )
  const sameCategory = candidates.filter(({ post }) =>
    categoriesOf(post).some((category) => currentCategories.has(category)),
  )
  const others = candidates.filter((candidate) => !sameCategory.includes(candidate))

  return [...sameCategory, ...others].slice(0, limit).map(({ post, date }) => ({
    path: blogPageUrl(post.path, locale),
    title: post.title || '',
    description: post.description || '',
    date,
  }))
}
