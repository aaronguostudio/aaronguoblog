// Gives each blog post a JPG social image when og:image is WebP or a PNG over 600 KB.
// LinkedIn and Mastodon build link previews on their servers and skip WebP images.
// Usage: node scripts/social-images.mjs [content/blogs/en/49.post.md ...]  (default: every post)
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import sharp from 'sharp'

const root = fileURLToPath(new URL('..', import.meta.url))
export const SOCIAL_IMAGE_LIMIT = 600 * 1024

export async function exportSocialJpg(source, destination) {
  await sharp(source)
    .resize({ width: 1200, withoutEnlargement: true })
    .flatten({ background: '#000000' })
    .jpeg({ quality: 84, mozjpeg: true })
    .toFile(destination)
}

async function main() {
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
    const match = frontmatter?.match(/^ogImage:\s*(['"]?)(\/[^'"\n]+\.(?:webp|png))\1[ \t]*$/m)
    if (!match) continue
    const [line, quote, image] = match
    const absolute = join(root, 'public', image)
    if (image.endsWith('.png') && statSync(absolute).size <= SOCIAL_IMAGE_LIMIT) continue
    const jpg = image.replace(/\.(webp|png)$/i, '-social.jpg')
    const jpgPath = join(root, 'public', jpg)
    if (!existsSync(jpgPath)) await exportSocialJpg(absolute, jpgPath)
    const updated = frontmatter.replace(line, `ogImage: ${quote}${jpg}${quote}`)
    writeFileSync(path, text.replace(frontmatter, updated))
    console.log(`${file} -> ${jpg}`)
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main()
