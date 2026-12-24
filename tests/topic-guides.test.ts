import { existsSync, readdirSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  TOPIC_GUIDES,
  findTopicGuide,
  layOutTopicGuide,
  topicGuideLinks,
} from '../utils/topic-guides'

const entry = (slug: string, keywords: string[] = []) => ({
  path: `/blogs/${slug}`,
  excerpt: `About ${slug}`,
  keywords,
})

describe('topic guides', () => {
  it('only names essays that exist, once per guide', () => {
    const files = readdirSync('content/blogs/en')
    for (const guide of TOPIC_GUIDES) {
      const slugs = guide.sections.flatMap((section) => section.essays.map((essay) => essay.slug))
      expect(new Set(slugs).size).toBe(slugs.length)
      for (const slug of slugs) {
        const file = files.find((name) => name.replace(/^\d+\.|\.md$/g, '') === slug)
        expect(file, slug).toBeTruthy()
        expect(existsSync(`content/blogs/zh/${file}`), slug).toBe(true)
      }
    }
  })

  it('keeps search descriptions within what results show', () => {
    for (const { description } of TOPIC_GUIDES) expect(description.en.length).toBeLessThan(161)
  })

  it('orders essays by the guide and appends new tagged ones with their own excerpt', () => {
    const guide = findTopicGuide('ai-coding')!
    const sections = layOutTopicGuide(
      guide,
      [
        entry('brand-new', ['AI 编程']),
        entry('unrelated', ['Finance']),
        entry('what-ai-code-can-change', ['AI 编程']),
        entry('one-person-project-ai-coding', ['AI 编程']),
      ],
      'zh',
    )
    expect(sections.map((section) => section.title)).toEqual(['代码由谁负责', ''])
    expect(sections[0].entries.map((item) => item.path)).toEqual([
      '/blogs/one-person-project-ai-coding',
      '/blogs/what-ai-code-can-change',
    ])
    expect(sections[0].entries[0].excerpt).toBe(guide.sections[0].essays[0].note.zh)
    expect(sections[1].entries).toEqual([entry('brand-new', ['AI 编程'])])
  })

  it('links an essay to the guides for its topics', () => {
    expect(topicGuideLinks(['AI coding', 'Codex', 'Finance'], 'zh')).toEqual([
      { path: '/topics/ai-coding', label: 'AI 编程' },
    ])
    expect(topicGuideLinks(undefined, 'en')).toEqual([])
    expect(findTopicGuide('finance')).toBeNull()
  })
})
