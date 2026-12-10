// Gives each blog post whose og:image is WebP a JPG social image beside its cover.
// LinkedIn and Mastodon build link previews on their servers and skip WebP images.
// Usage: node scripts/social-images.mjs [content/blogs/en/49.post.md ...]  (default: every post)
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const root = fileURLToPath(new URL('..', import.meta.url))
const files = process.argv.slice(2).length
  ? process.argv.slice(2)
  : ['en', 'zh'].flatMap((locale) =>
      readdirSync(join(root, 'content/blogs', locale))
        .filter((name) => name.endsWith('.md'))
        .map((name) => join('content/blogs', locale, name)),
    )

for (const file of files) {
  const path = join(root, file)
  const text = readFileSync(path, 'utf8')
  const frontmatter = text.match(/^---\n[\s\S]*?\n---\n/)?.[0]
  const match = frontmatter?.match(/^ogImage:\s*(['"]?)(\/[^'"\n]+\.webp)\1[ \t]*$/m)
  if (!match) continue
  const [line, quote, webp] = match
  const jpg = webp.replace(/\.webp$/, '-social.jpg')
  if (!existsSync(join(root, 'public', jpg))) {
    await sharp(join(root, 'public', webp))
      .resize({ width: 1200, withoutEnlargement: true })
      .flatten({ background: '#000000' })
      .jpeg({ quality: 84, mozjpeg: true })
      .toFile(join(root, 'public', jpg))
  }
  const updated = frontmatter.replace(line, `ogImage: ${quote}${jpg}${quote}`)
  writeFileSync(path, text.replace(frontmatter, updated))
  console.log(`${file} -> ${jpg}`)
}
