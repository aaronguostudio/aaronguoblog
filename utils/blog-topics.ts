/**
 * The shared topics essays are tagged with, in both languages. An essay's `tags` start with one
 * to four of these; names and narrower subjects (e.g. "Codex", "DHH", "Quantization") may follow
 * for search. Reuse a topic before adding one: a topic only connects essays once two of them share it.
 */
export const BLOG_TOPICS = [
  { id: 'ai-agents', label: 'AI agents', zhLabel: 'AI agent' },
  { id: 'ai-coding', label: 'AI coding', zhLabel: 'AI 编程' },
  { id: 'ai-workflows', label: 'AI workflows', zhLabel: 'AI 工作流' },
  { id: 'verification', label: 'Verifying AI work', zhLabel: '验证 AI 的工作' },
  { id: 'model-evaluation', label: 'Model evaluation', zhLabel: '模型评测' },
  { id: 'how-ai-works', label: 'How AI works', zhLabel: 'AI 原理' },
  { id: 'local-ai', label: 'Local AI', zhLabel: '本地 AI' },
  { id: 'ai-costs', label: 'AI costs', zhLabel: 'AI 成本' },
  { id: 'ai-research', label: 'AI research', zhLabel: 'AI 研究' },
  { id: 'ai-industry', label: 'AI industry', zhLabel: 'AI 行业' },
  { id: 'enterprise-ai', label: 'Enterprise AI', zhLabel: '企业 AI' },
  { id: 'ai-creation', label: 'Creating with AI', zhLabel: 'AI 创作' },
  { id: 'software-teams', label: 'Software teams', zhLabel: '软件团队' },
  { id: 'web-development', label: 'Web development', zhLabel: 'Web 开发' },
  { id: 'data-tools', label: 'Data tools', zhLabel: '数据工具' },
  { id: 'game-development', label: 'Game development', zhLabel: '游戏开发' },
  { id: 'cryptography', label: 'Cryptography', zhLabel: '密码学' },
  { id: 'mathematics', label: 'Mathematics', zhLabel: '数学' },
  { id: 'finance', label: 'Finance', zhLabel: '金融' },
  { id: 'business-models', label: 'Business models', zhLabel: '商业模式' },
  { id: 'customer-needs', label: 'Customer needs', zhLabel: '客户需求' },
  { id: 'judgment', label: 'Judgment', zhLabel: '判断力' },
  { id: 'attention', label: 'Focus and attention', zhLabel: '专注与注意力' },
  { id: 'career', label: 'Career and growth', zhLabel: '职业与成长' },
  { id: 'family', label: 'Family life', zhLabel: '家庭生活' },
  { id: 'building-in-public', label: 'Building in public', zhLabel: '公开构建' },
] as const

export type BlogTopicId = (typeof BLOG_TOPICS)[number]['id']

/** "AI Coding", "ai-coding" and "AI coding" are one tag; so are "AI编程" and "AI 编程". */
function tagKey(tag: string): string {
  return tag
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\s_-]+/g, '')
}

const TOPIC_BY_KEY = new Map<string, BlogTopicId>(
  BLOG_TOPICS.flatMap(({ id, label, zhLabel }) =>
    [id, label, zhLabel].map((name) => [tagKey(name), id] as const),
  ),
)

/** The shared topic a tag names in either language, or null for any other tag. */
export function blogTopicId(tag: unknown): BlogTopicId | null {
  return typeof tag === 'string' ? TOPIC_BY_KEY.get(tagKey(tag)) || null : null
}

export interface BlogTagKeys {
  topics: Set<string>
  names: Set<string>
}

/** An essay's tags as comparable keys: shared topics, and everything else as names. */
export function blogTagKeys(tags: unknown): BlogTagKeys {
  const keys: BlogTagKeys = { topics: new Set(), names: new Set() }
  for (const tag of Array.isArray(tags) ? tags : []) {
    if (typeof tag !== 'string' || !tagKey(tag)) continue
    const topic = blogTopicId(tag)
    if (topic) keys.topics.add(topic)
    else keys.names.add(tagKey(tag))
  }
  return keys
}
