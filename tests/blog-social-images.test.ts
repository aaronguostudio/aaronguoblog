import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const SOCIAL_IMAGE_LIMIT = 600 * 1024

const root = join(__dirname, '..')
const posts = ['en', 'zh'].flatMap((locale) =>
  readdirSync(join(root, 'content/blogs', locale))
    .filter((name) => name.endsWith('.md'))
    .map((name) => join('content/blogs', locale, name)),
)

describe('blog social images', () => {
  it('give every post a JPG or PNG og:image that exists', () => {
    const problems = posts.flatMap((file) => {
      const frontmatter = readFileSync(join(root, file), 'utf8').match(/^---\n([\s\S]*?)\n---/)?.[1] || ''
      const image = frontmatter.match(/^ogImage:\s*['"]?([^'"\n]+?)['"]?\s*$/m)?.[1]
      if (!image) return []
      if (!/\.(jpe?g|png)$/i.test(image)) return [`${file}: ${image} is not JPG or PNG`]
      const filePath = join(root, 'public', image)
      if (!existsSync(filePath)) return [`${file}: ${image} does not exist`]
      const bytes = statSync(filePath).size
      if (bytes > SOCIAL_IMAGE_LIMIT) return [`${file}: ${image} is ${bytes} bytes, over 600 KB`]
      return []
    })
    expect(
      problems,
      'LinkedIn and Mastodon skip WebP link previews, and images over 600 KB time out in some crawlers. Run `node scripts/social-images.mjs <post>` to export a JPG.',
    ).toEqual([])
  })
})
