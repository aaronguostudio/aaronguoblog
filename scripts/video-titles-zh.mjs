#!/usr/bin/env node
// Every public video needs a Chinese title for the /zh pages (data/video-titles-zh.json).
//
//   node scripts/video-titles-zh.mjs                        check; exit 1 and list what is missing
//   node scripts/video-titles-zh.mjs --zh-title=ID=中文标题   add or replace titles, then check
//
// scripts/sync-public-videos.sh runs this before it commits, so main never gets a video
// without a Chinese title.
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const CHINESE = /[㐀-鿿]/

/** Videos and shorts in the catalog, newest first per channel. */
export function catalogVideos(catalog) {
  return Object.values(catalog.channels).flatMap((library) => [
    ...library.videos,
    ...(library.shorts ?? []),
  ])
}

/** Videos whose Chinese title is missing or has no Chinese in it. */
export function missingTitles(catalog, titles) {
  return catalogVideos(catalog).filter((video) => !CHINESE.test(titles[video.id] ?? ''))
}

/** Applies `--zh-title=ID=标题` arguments. Throws on an unknown ID or a title without Chinese. */
export function applyTitles(catalog, titles, args) {
  const ids = new Set(catalogVideos(catalog).map((video) => video.id))
  const next = { ...titles }
  for (const arg of args) {
    if (!arg.startsWith('--zh-title=')) throw new Error(`Unknown argument: ${arg}`)
    const value = arg.slice('--zh-title='.length)
    const split = value.indexOf('=')
    const id = value.slice(0, split)
    const title = value.slice(split + 1).trim()
    if (split < 1 || !ids.has(id)) throw new Error(`No video with ID "${id}" in data/youtube.json`)
    if (!CHINESE.test(title)) throw new Error(`The title for ${id} has no Chinese in it: "${title}"`)
    next[id] = title
  }
  return next
}

function main() {
  const root = new URL('../data/', import.meta.url)
  const titlesFile = new URL('video-titles-zh.json', root)
  const catalog = JSON.parse(readFileSync(new URL('youtube.json', root), 'utf8'))
  const titles = JSON.parse(readFileSync(titlesFile, 'utf8'))
  const args = process.argv.slice(2)

  if (args.length) {
    const next = applyTitles(catalog, titles, args)
    writeFileSync(titlesFile, JSON.stringify(next, null, 2) + '\n')
    Object.assign(titles, next)
  }

  const missing = missingTitles(catalog, titles)
  if (!missing.length) {
    console.log('Every video has a Chinese title.')
    return
  }
  console.error(`${missing.length} video(s) have no Chinese title for the /zh pages:`)
  for (const video of missing) console.error(`  ${video.id}  ${video.title}`)
  console.error(
    '\nTranslate each title in the style of data/video-titles-zh.json (plain Chinese; keep names,',
    '\nsong titles and products in their original form) and pass them in, for example:',
    `\n  scripts/sync-public-videos.sh --zh-title=${missing[0].id}=中文标题`,
    `\n  node scripts/video-titles-zh.mjs --zh-title=${missing[0].id}=中文标题`,
  )
  process.exitCode = 1
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    main()
  } catch (error) {
    console.error(error.message)
    process.exitCode = 1
  }
}
