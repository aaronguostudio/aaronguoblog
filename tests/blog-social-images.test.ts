import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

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
      if (!existsSync(join(root, 'public', image))) return [`${file}: ${image} does not exist`]
      return []
    })
    expect(
      problems,
      'LinkedIn and Mastodon skip WebP link previews. Run `node scripts/social-images.mjs <post>` to export a JPG.',
    ).toEqual([])
  })
})
