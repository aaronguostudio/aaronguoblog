import { describe, expect, it } from 'vitest'
import { BLOG_TOPICS, blogTagKeys, blogTopicId } from '../utils/blog-topics'

describe('blog topics', () => {
  it('names each topic once in each language', () => {
    for (const key of ['id', 'label', 'zhLabel'] as const) {
      const ids = BLOG_TOPICS.map((topic) => blogTopicId(topic[key]))
      expect(ids).toEqual(BLOG_TOPICS.map((topic) => topic.id))
    }
  })

  it('reads the spellings of one topic as the same tag', () => {
    for (const tag of ['AI coding', 'ai-coding', 'AI Coding', 'AI 编程', 'AI编程']) {
      expect(blogTopicId(tag)).toBe('ai-coding')
    }
    expect(blogTopicId('Codex')).toBeNull()
  })

  it('separates topics from names and ignores unusable tags', () => {
    const { topics, names } = blogTagKeys(['AI coding', 'ai-coding', 'Claude Code', '', null])
    expect([...topics]).toEqual(['ai-coding'])
    expect([...names]).toEqual(['claudecode'])
    expect(blogTagKeys(undefined)).toEqual({ topics: new Set(), names: new Set() })
  })
})
