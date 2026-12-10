// English labels are sentence case: "AI-native systems", not "AI Native Systems".
export const BLOG_CATEGORIES = [
  {
    id: 'ai-native-systems',
    label: 'AI-native systems',
    zhLabel: 'AI 原生系统',
    description:
      "How AI models and agents really work: checking AI's work, reviewing AI-written code, pricing tokens, running local models and testing new models on real tasks.",
    zhDescription:
      '关于 AI 原生系统的文章：模型和 Agent 在实际工作里怎样运转。怎样检查 AI 的工作、审 AI 写的代码、算清 Token 和套餐的成本，在 MacBook 上运行免费模型，以及在真实任务里测试 GPT-6 Astra 这样的新模型。',
  },
  {
    id: 'product-execution',
    label: 'Product execution',
    zhLabel: '产品与执行',
    description:
      'Notes from shipping: building a blog in a day, learning a graph database, moving web scraping to the cloud, and turning AI enthusiasm into useful products.',
    zhDescription:
      '关于产品与执行的文章：把想法真正做出来。快速搭起个人博客、学习图数据库 Neo4j、把网页抓取迁移到云端，以及我为什么认同 DHH 对 AI 的热情：认真尝试，用实际结果更新判断，再把能力变成真正有用的产品。',
  },
  {
    id: 'business-strategy',
    label: 'Business strategy',
    zhLabel: '商业与战略',
    description:
      'Business and strategy through real cases: a Las Vegas timeshare pitch, a McKinsey forecast for 2035, AI for finance teams, SpaceX, and a school fair stall.',
    zhDescription:
      '关于商业与战略的文章：用真实案例看销售文化、客户需求和长期判断。从拉斯维加斯的分时度假推销、麦肯锡对 2035 年财富管理的预测、交给金融团队的 AI 技术栈，到 SpaceX 的新业务和女儿在学校的摊位。',
  },
  {
    id: 'personal-operating-system',
    label: 'Personal operating system',
    zhLabel: '个人操作系统',
    description:
      'How I run work and life with AI: redesigning routines around family and health, nearly burning out at 10x output, rethinking goals, and handing work to agents.',
    zhDescription:
      '关于个人操作系统的文章：我怎样用 AI 安排工作和生活。围绕家人和健康重新设计日常，效率提升 10 倍后差点累垮，重新审视追了 15 年的目标，读《纳瓦尔宝典》，以及在去加州的特斯拉上把工作交给 Codex。',
  },
  {
    id: 'creation-media',
    label: 'Creation and media',
    zhLabel: '创作与媒体',
    description:
      'Making things with AI: a studio that turns rough ideas into bilingual posts, a Mac mini running my content work, a browser game, and why taste still matters.',
    zhDescription:
      '关于创作与媒体的文章：用 AI 做内容和作品。一个把粗略想法变成双语文章的 AI 内容工作室、一台撑起整个内容运营的 Mac Mini、和 AI 慢慢打磨的游戏 Orbit Courier，以及为什么 AI 不会让每个人都成为创作者。',
  },
] as const

export type BlogCategoryId = (typeof BLOG_CATEGORIES)[number]['id']

type BlogCategoryInput = {
  category?: unknown
  categories?: unknown
  tags?: unknown
  topics?: unknown
}

const CATEGORY_IDS = new Set<string>(BLOG_CATEGORIES.map((category) => category.id))

const CATEGORY_ALIASES: Record<string, BlogCategoryId> = {
  ai: 'ai-native-systems',
  'ai-native': 'ai-native-systems',
  'agentic-ai': 'ai-native-systems',
  agents: 'ai-native-systems',
  anthropic: 'ai-native-systems',
  chatgpt: 'ai-native-systems',
  mcp: 'ai-native-systems',
  workflow: 'ai-native-systems',

  engineering: 'product-execution',
  execution: 'product-execution',
  product: 'product-execution',
  productivity: 'product-execution',
  'building-in-public': 'product-execution',
  openclaw: 'product-execution',

  entrepreneurship: 'business-strategy',
  finance: 'business-strategy',
  'financial-analysis': 'business-strategy',
  'financial-services': 'business-strategy',
  judgment: 'business-strategy',
  strategy: 'business-strategy',
  'wealth-management': 'business-strategy',

  'career-strategy': 'personal-operating-system',
  'continuous-learning': 'personal-operating-system',
  'deep-work': 'personal-operating-system',
  life: 'personal-operating-system',
  'personal-systems': 'personal-operating-system',
  'system-thinking': 'personal-operating-system',

  'creation-and-media': 'creation-media',
  'content-creation': 'creation-media',
  creativity: 'creation-media',
  media: 'creation-media',
  opinion: 'creation-media',
  writing: 'creation-media',
}

function slugify(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export function normalizeBlogCategoryId(value: unknown): BlogCategoryId | null {
  if (typeof value !== 'string') return null

  const id = slugify(value)
  if (CATEGORY_IDS.has(id)) return id as BlogCategoryId

  return CATEGORY_ALIASES[id] || null
}

function explicitCategoryValues(input: BlogCategoryInput): unknown[] {
  if (Array.isArray(input.categories) && input.categories.length > 0) return input.categories
  if (typeof input.category === 'string') return [input.category]
  return []
}

export function getBlogCategories(input: BlogCategoryInput): BlogCategoryId[] {
  const explicitValues = explicitCategoryValues(input)
  const seen = new Set<BlogCategoryId>()

  explicitValues.forEach((value) => {
    const category = normalizeBlogCategoryId(value)
    if (category) seen.add(category)
  })

  const explicitCategories = [...seen]
  if (explicitCategories.length > 0) return explicitCategories

  const legacyValues = [
    ...(Array.isArray(input.topics) ? input.topics : []),
    ...(Array.isArray(input.tags) ? input.tags : []),
  ]
  for (const value of legacyValues) {
    const category = normalizeBlogCategoryId(value)
    if (category) return [category]
  }

  return []
}

export function getBlogCategoryLabel(categoryId: string, locale = 'en') {
  const category = BLOG_CATEGORIES.find((item) => item.id === categoryId)
  if (!category) return categoryId

  return locale === 'zh' ? category.zhLabel : category.label
}

/** Search and share description for a category page. */
export function getBlogCategoryDescription(categoryId: string, locale = 'en') {
  const category = BLOG_CATEGORIES.find((item) => item.id === categoryId)
  if (!category) return ''

  return locale === 'zh' ? category.zhDescription : category.description
}

export function createCategoryCounts(posts: BlogCategoryInput[]) {
  const counts = new Map<BlogCategoryId, number>()

  posts.forEach((post) => {
    getBlogCategories(post).forEach((category) => {
      counts.set(category, (counts.get(category) || 0) + 1)
    })
  })

  return new Map(BLOG_CATEGORIES.flatMap((category) => {
    const count = counts.get(category.id)
    return count ? [[category.id, count] as const] : []
  }))
}
