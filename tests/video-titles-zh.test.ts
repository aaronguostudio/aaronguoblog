import { describe, expect, it } from 'vitest'
import youtube from '../data/youtube.json'
import zhTitles from '../data/video-titles-zh.json'
// @ts-expect-error plain .mjs script without types
import { applyTitles, missingTitles } from '../scripts/video-titles-zh.mjs'

const catalog = {
  channels: {
    a: {
      videos: [{ id: 'v1', title: 'First' }],
      shorts: [{ id: 's1', title: 'Short' }],
    },
  },
}

describe('Chinese video titles', () => {
  it('has a Chinese title for every video and short on the site', () => {
    const missing = missingTitles(youtube, zhTitles).map(
      (video: { id: string; title: string }) => `${video.id} ${video.title}`,
    )
    expect(
      missing,
      'Add them with: node scripts/video-titles-zh.mjs --zh-title=ID=中文标题',
    ).toEqual([])
  })

  it('counts a title without Chinese, or no title, as missing', () => {
    expect(missingTitles(catalog, { v1: '第一个', s1: 'Short' }).map((v: { id: string }) => v.id))
      .toEqual(['s1'])
    expect(missingTitles(catalog, {}).map((v: { id: string }) => v.id)).toEqual(['v1', 's1'])
  })

  it('adds titles from --zh-title and rejects unknown IDs and untranslated titles', () => {
    expect(applyTitles(catalog, { v1: '旧' }, ['--zh-title=v1=新标题', '--zh-title=s1=短片=一'])).toEqual({
      v1: '新标题',
      s1: '短片=一',
    })
    expect(() => applyTitles(catalog, {}, ['--zh-title=nope=标题'])).toThrow('No video with ID')
    expect(() => applyTitles(catalog, {}, ['--zh-title=v1=First'])).toThrow('no Chinese')
  })
})
