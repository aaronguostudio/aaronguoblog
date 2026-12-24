import { sortBlogPosts } from './blog-order'
import { getBlogCategories } from './blog-taxonomy'
import { blogTagKeys } from './blog-topics'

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

/** A shared name ("Codex") says less about the subject than a shared topic ("AI coding"). */
const NAME_WEIGHT = 0.5
/** Enough to order equally related posts, too little to outrank a shared topic. */
const CATEGORY_WEIGHT = 0.5

/** Turns a content path such as /blogs/zh/slug into the page URL /zh/blogs/slug. */
export function blogPageUrl(contentPath: string, locale: string): string {
  const slug = contentPath.replace(/^\/blogs\/(en|zh)\//, '')
  return locale === 'zh' ? `/zh/blogs/${slug}` : `/blogs/${slug}`
}

/** How strongly two essays are related: rare shared tags count more than common ones. */
function relevanceScorer(posts: RelatedPostSource[]) {
  const profiles = new Map(
    posts.map((post) => {
      const { topics, names } = blogTagKeys(post.meta?.tags)
      const categories = new Set<string>(getBlogCategories((post.meta || {}) as CategoryInput))
      return [post.path, { topics, names, categories }] as const
    }),
  )
  const uses = new Map<string, number>()
  for (const { topics, names } of profiles.values()) {
    for (const key of [...topics, ...names]) uses.set(key, (uses.get(key) || 0) + 1)
  }
  const rarity = (key: string) => Math.log(1 + posts.length / uses.get(key)!)
  const shared = (a: Set<string>, b: Set<string>) => [...a].filter((key) => b.has(key))
  const sum = (keys: string[]) => keys.reduce((total, key) => total + rarity(key), 0)

  return (a: string, b: string) => {
    const one = profiles.get(a)!
    const two = profiles.get(b)!
    const byTags =
      sum(shared(one.topics, two.topics)) + NAME_WEIGHT * sum(shared(one.names, two.names))
    const byCategory = shared(one.categories, two.categories).length ? CATEGORY_WEIGHT : 0
    return { byTags, total: byTags + byCategory }
  }
}

/**
 * Up to `limit` posts to read next for every post, by content path: the most related first,
 * the newest first among equals. A post nobody would link to then takes the last place on the
 * essay it is most related to, so no essay with a shared tag drops out of reach as it ages.
 */
function relatedPaths(posts: RelatedPostSource[], limit: number): Map<string, string[]> {
  const score = relevanceScorer(posts)
  const picks = new Map(
    posts.map(({ path }) => [
      path,
      posts
        .filter((post) => post.path !== path)
        .map((post) => ({ path: post.path, total: score(path, post.path).total }))
        // Stable: equal scores keep the newest-first order of `posts`.
        .sort((a, b) => b.total - a.total)
        .slice(0, limit)
        .map((post) => post.path),
    ]),
  )
  if (limit < 2) return picks

  const inbound = new Map<string, number>()
  for (const path of [...picks.values()].flat()) inbound.set(path, (inbound.get(path) || 0) + 1)
  const changed = new Set<string>()

  for (const { path } of posts) {
    if (inbound.get(path)) continue
    const host = posts
      .map((post) => ({ path: post.path, ...score(path, post.path) }))
      .filter((post) => {
        const last = picks.get(post.path)!.at(-1)
        return (
          post.path !== path &&
          post.byTags > 0 &&
          !changed.has(post.path) &&
          // Never fix one unreachable essay by making another one unreachable.
          inbound.get(last!)! > 1
        )
      })
      .sort((a, b) => b.total - a.total)[0]
    if (!host) continue
    const list = picks.get(host.path)!
    const dropped = list.pop()!
    list.push(path)
    inbound.set(dropped, inbound.get(dropped)! - 1)
    inbound.set(path, 1)
    changed.add(host.path)
  }
  return picks
}

/** Up to `limit` published posts to read after the current one. See `relatedPaths`. */
export function pickRelatedPosts(
  posts: RelatedPostSource[],
  currentPath: string,
  locale: string,
  limit = 3,
): RelatedPost[] {
  // An unpublished current post (seen in development) still gets suggestions.
  const candidates = sortBlogPosts(
    posts
      .filter((post) => post.path === currentPath || post.meta?.published === true)
      .map((post) => ({ post, date: String(post.meta?.date || ''), sourceId: post.id })),
  ).map(({ post }) => post)
  const byPath = new Map(candidates.map((post) => [post.path, post]))

  return (relatedPaths(candidates, limit).get(currentPath) || []).map((path) => {
    const post = byPath.get(path)!
    return {
      path: blogPageUrl(post.path, locale),
      title: post.title || '',
      description: post.description || '',
      date: String(post.meta?.date || ''),
    }
  })
}
