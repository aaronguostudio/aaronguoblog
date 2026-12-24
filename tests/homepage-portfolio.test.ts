import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  formatListDate,
  localVideoTitle,
  mergeWriting,
  splitVideoTitle,
  videoDay,
  type HomeWritingItem,
} from '../utils/home-feed'

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8')
const home = read('../pages/index.vue')
const writing = read('../components/main/writing.vue')
const hero = read('../components/main/hero.vue')
const panel = read('../components/main/ReelPanel.vue')
const signal = read('../components/main/signal.vue')
const videos = read('../components/main/videos.vue')

const essay = (date: string, title = date): HomeWritingItem => ({
  kind: 'essay',
  path: '/blogs/' + title,
  title,
  description: '',
  date,
})
const note = (date: string, title = date): HomeWritingItem => ({
  ...essay(date, title),
  kind: 'note',
  path: '/notes/' + title,
})

describe('personal portfolio homepage', () => {
  it('places the introduction, selected work, writing, then Signal and Videos side by side', () => {
    const sections = [...home.matchAll(/<Main(\w+)\b/g)].map((match) => match[1])
    expect(sections).toEqual(['Hero', 'Build', 'Writing', 'Signal', 'Videos'])
    expect(home).toMatch(/class="folio-updates">\s*<MainSignal \/>\s*<MainVideos \/>/)
  })

  it('links dated essays and notes and both archives from the writing section', () => {
    expect(writing).toContain('localePath(post.path)')
    expect(writing).toContain('localePath(featured.path)')
    expect(writing).toContain('<time')
    expect(writing).toContain("localePath({ path: '/blogs', query: { type: 'essays' } })")
    expect(writing).toContain("localePath({ path: '/blogs', query: { type: 'notes' } })")
    expect(writing).toContain('queryCollection(notesCollection)')
  })

  it('lists the latest three Signal editions and the latest three videos', () => {
    expect(signal).toContain('signalEditions.slice(0, 3)')
    expect(signal).toContain("localePath('/signal/editions/' + edition.date)")
    expect(videos).toContain('.slice(0, 3)')
    expect(videos).toContain("localePath('/videos')")
  })

  it('keeps the sound toggle with the reel and marks only links that leave the site', () => {
    expect(hero).toContain('class="reel-sound"')
    expect(hero).toContain(':aria-pressed="soundOn"')
    expect(hero).toMatch(/role="group" :aria-label="t\('portfolio\.reelPieces'\)"/)
    expect(panel).toContain('<MainExternalMark v-if="leavesSite"')
    expect(panel).toContain('/^https?:/.test(props.href)')
  })

  it('opens the reel’s right side with AGI Next Year, then Getaway', () => {
    const pieces = hero.slice(hero.indexOf('const pieces'), hero.indexOf('const slides'))
    const ids = [...pieces.matchAll(/(?:\bid: |recording\(\s*)'([a-z-]+)'/g)].map((match) => match[1])
    const intro = ids.indexOf('intro')
    expect(ids.slice(intro, intro + 3)).toEqual(['intro', 'agi-next-year', 'film'])
  })

  it('does not count the intro when phones pick the first card before hydration', () => {
    expect(hero).toMatch(
      /'--reel-mobile-first': slides\.value\s*\.filter\(\(slide\) => slide\.id !== 'intro'\)/,
    )
  })

  it('ships a poster and a clip for every recording in the reel', () => {
    const ids = [...hero.matchAll(/recording\(\s*'([a-z-]+)'/g)].map((match) => match[1])
    expect(ids).toContain('agi-next-year')
    const missing = ids
      .flatMap((id) => [`${id}.webp`, `${id}-preview.mp4`])
      .filter((file) => !existsSync(new URL('../public/portfolio/reel/' + file, import.meta.url)))
    expect(missing).toEqual([])
  })
})

describe('homepage writing feed', () => {
  it('mixes notes with essays by date, newest first', () => {
    const merged = mergeWriting(
      [essay('2026-12-09'), essay('2026-10-17'), essay('2026-08-01')],
      [note('2026-10-07'), note('2026-08-04')],
    )
    expect(merged.map((item) => item.kind + ' ' + item.date)).toEqual([
      'essay 2026-12-09',
      'essay 2026-10-17',
      'note 2026-10-07',
      'note 2026-08-04',
      'essay 2026-08-01',
    ])
  })

  it('keeps the essays’ own order on a shared day and puts an essay before a same-day note', () => {
    const merged = mergeWriting(
      [essay('2026-11-29', 'second'), essay('2026-11-29', 'first')],
      [note('2026-11-29', 'note')],
      2,
    )
    expect(merged.map((item) => item.title)).toEqual(['second', 'first'])
  })

  it('writes list dates as “Dec 9” and “12月9日”, adding the year only when it differs', () => {
    expect(formatListDate('2026-12-09', 'en', 2026)).toBe('Dec 9')
    expect(formatListDate('2026-12-09', 'zh', 2026)).toBe('12月9日')
    expect(formatListDate('2025-11-30', 'en', 2026)).toBe('Nov 30, 2025')
    expect(formatListDate('2025-11-30', 'zh', 2026)).toBe('2025年11月30日')
  })

  it('dates an upload by the channel’s own day', () => {
    expect(videoDay('2026-11-30T04:19:39Z')).toBe('2026-11-29')
  })

  it('splits a YouTube title into its title and series', () => {
    expect(
      splitVideoTitle(
        'Knuth Pauses Errata and a 25 KB OS Boots into a Chatbot | The AI Brief, Nov 28',
        'en',
      ),
    ).toEqual({
      title: 'Knuth Pauses Errata and a 25 KB OS Boots into a Chatbot',
      series: 'The AI Brief',
    })
    expect(
      splitVideoTitle('Both Hands / 双手 — The Robot That Raised Her Grew Old | Short Film', 'en'),
    ).toEqual({ title: 'Both Hands — The Robot That Raised Her Grew Old', series: 'Short Film' })
    expect(splitVideoTitle('Both Hands / 双手 — The Robot | Short Film', 'zh').title).toBe(
      'Both Hands / 双手 — The Robot',
    )
    expect(splitVideoTitle('His AI Ships 100 Features a Day.', 'en')).toEqual({
      title: 'His AI Ships 100 Features a Day.',
      series: undefined,
    })
  })

  it('shows the Chinese title on Chinese pages and keeps the series', () => {
    const raw = 'Knuth Pauses Errata and a 25 KB OS Boots into a Chatbot | The AI Brief, Nov 28'
    expect(localVideoTitle(raw, 'zh', '中文标题')).toEqual({
      title: '中文标题',
      series: 'The AI Brief',
    })
    expect(localVideoTitle(raw, 'en', '中文标题').title).toBe(
      'Knuth Pauses Errata and a 25 KB OS Boots into a Chatbot',
    )
    // A video synced after the last translation still shows its English title.
    expect(localVideoTitle('New Video | The AI Brief, Dec 1', 'zh', undefined).title).toBe('New Video')
  })
})
