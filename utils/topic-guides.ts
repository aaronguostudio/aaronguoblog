import { BLOG_TOPICS, blogTagKeys, type BlogTopicId } from './blog-topics'

type Localized = { en: string; zh: string }

export interface TopicGuide {
  id: BlogTopicId
  /** Search and share text. */
  description: Localized
  intro: Localized
  /** Essays in reading order, by slug. Tagged essays left out here are listed after these. */
  sections: { title: Localized; essays: { slug: string; note: Localized }[] }[]
}

/** Topics with enough essays for a page of their own at /topics/<id>. */
export const TOPIC_GUIDES: TopicGuide[] = [
  {
    id: 'ai-coding',
    description: {
      en: 'Essays on building software with AI: who owns the result, how deeply to review generated code, how to check it, and which models and tools to use.',
      zh: '关于 AI 编程的文章，按阅读顺序整理：AI 写的代码由谁负责，审查要做到多深，怎样检查结果，模型和工具怎么选，以及我用 AI 做博客和浏览器游戏的过程。',
    },
    intro: {
      en: 'AI writes code faster than a team can read it. These essays cover what I have changed because of that, at work and in my own projects. If you only read two, start with the first two.',
      zh: 'AI 写代码的速度，已经超过了团队读代码的速度。这些文章写的是我在工作和自己的项目里因此做了哪些改变。只想读两篇的话，从最前面两篇开始。',
    },
    sections: [
      {
        title: { en: 'Who answers for the code', zh: '代码由谁负责' },
        essays: [
          {
            slug: 'one-person-project-ai-coding',
            note: {
              en: 'Why one person should hold a bounded project from start to finish, while the team owns the boundaries and the evidence.',
              zh: '为什么一个边界清楚的项目应该由一个人从头负责到尾，团队则守住边界和验证标准。',
            },
          },
          {
            slug: 'what-ai-code-can-change',
            note: {
              en: 'Four levels of review, chosen by what the code is allowed to change instead of how long the diff is.',
              zh: '审查分四个层次，看代码有权改变什么，不看改了多少行。',
            },
          },
          {
            slug: 'dhh-the-joy-of-building',
            note: {
              en: 'Some of my team trust AI and some don’t. A way to settle it on one task that everyone understands.',
              zh: '团队里有人信任 AI，有人还不放心。可以先挑一个大家都懂的任务，一起看结果。',
            },
          },
        ],
      },
      {
        title: { en: 'Checking the work', zh: '检查结果' },
        essays: [
          {
            slug: 'check-ai-work',
            note: {
              en: 'A checkout that passes its tests and still overcharges, and the three kinds of cases that catch it.',
              zh: '一个通过了测试却仍然多收钱的结账程序，以及能查出问题的三类情况。',
            },
          },
          {
            slug: 'sonnet-effort-task-boundaries',
            note: {
              en: 'When an agent does more than you asked, a clear finish line helps more than a higher effort setting.',
              zh: 'agent 做得比要求的还多时，说清楚做到哪里结束，比调高 effort 更有用。',
            },
          },
        ],
      },
      {
        title: { en: 'Models and tools', zh: '模型和工具' },
        essays: [
          {
            slug: 'deepseek-harness-teardown',
            note: {
              en: 'What I found reading DeepSeek’s open-source agent harness, and the three ideas I took into my own setup.',
              zh: '我读 DeepSeek 开源的 agent harness 学到了什么，以及搬进自己系统里的三个做法。',
            },
          },
          {
            slug: 'qwen4-macbook',
            note: {
              en: 'A free model on a laptop takes the same two coding tests as Claude, GPT, Gemini and Grok.',
              zh: '让笔记本上的免费模型和 Claude、GPT、Gemini、Grok 做同样的两道编程题。',
            },
          },
        ],
      },
      {
        title: { en: 'Things I built this way', zh: '我这样做出来的东西' },
        essays: [
          {
            slug: 'building-orbit-courier',
            note: {
              en: 'A browser game made in many small passes, including the ones I threw away.',
              zh: '一个一遍遍慢慢打磨出来的浏览器游戏，也包括那些被放弃的尝试。',
            },
          },
          {
            slug: 'build-blog-in-one-day',
            note: {
              en: 'Where I started in April 2025: the first version of this blog, with AI as a coding assistant.',
              zh: '2025 年 4 月的起点：这个博客的第一版，当时 AI 还只是写代码的助手。',
            },
          },
        ],
      },
    ],
  },
  {
    id: 'model-evaluation',
    description: {
      en: 'Essays on judging AI models by real work: hands-on tests of GPT-6 Astra and Qwen4, what a benchmark score leaves out, and what to check before you switch.',
      zh: '关于模型评测的文章，按阅读顺序整理：在真实工作里试用 GPT-6 Astra 和 Qwen4，看懂跑分没有告诉你的事，以及换模型之前要先确认什么、怎样用自己的例子来比较。',
    },
    intro: {
      en: 'A new model arrives every few weeks, with a chart that puts it near the top. These essays are how I decide whether one deserves a place in my own work, and for which jobs.',
      zh: '每隔几周就有一个新模型发布，附上一张排名靠前的图表。这些文章写的是我怎么判断一个模型值不值得用进自己的工作，又该把哪些活交给它。',
    },
    sections: [
      {
        title: { en: 'Trying them on real work', zh: '放进真实工作里试' },
        essays: [
          {
            slug: 'qwen4-macbook',
            note: {
              en: 'Five models, two coding tests, one MacBook. The times, the mistakes, and the jobs I now give the free one.',
              zh: '五个模型、两道编程题、一台 MacBook。各用了多久，错在哪里，以及我现在把哪些活交给免费模型。',
            },
          },
          {
            slug: 'gpt-6-astra-real-work',
            note: {
              en: 'Six observations from a deployment across Azure, Linux and Windows, and from everyday writing.',
              zh: '一次横跨 Azure、Linux 和 Windows 的部署，加上日常写作，得出的六点观察。',
            },
          },
        ],
      },
      {
        title: { en: 'Reading the scores', zh: '看懂分数' },
        essays: [
          {
            slug: 'gpt-6-3-astra',
            note: {
              en: 'One point behind first place at a quarter of the cost, and what OpenAI’s own system card says got worse.',
              zh: '比第一名低 1 分，成本只有四分之一，以及 OpenAI 自己的系统卡里写了哪些退步。',
            },
          },
          {
            slug: 'sonnet-effort-task-boundaries',
            note: {
              en: 'Why the highest effort setting scored lower on one benchmark, and what that says about the task.',
              zh: '为什么在一项评测里，最高的 effort 得分反而更低，这又说明了任务本身的什么问题。',
            },
          },
        ],
      },
      {
        title: { en: 'Before you switch', zh: '换模型之前' },
        essays: [
          {
            slug: 'gemini-4-argon-output-work',
            note: {
              en: 'How to tell whether an announced model is one you can use yet.',
              zh: '一个模型宣布发布之后，怎么确认自己现在到底能不能用上。',
            },
          },
          {
            slug: 'how-ai-models-get-smaller',
            note: {
              en: 'One small model saved at four precisions, to show what compression costs and how to test it on your own examples.',
              zh: '把一个小模型存成四种精度，看压缩会丢掉什么，再用自己的例子去检验。',
            },
          },
        ],
      },
    ],
  },
]

const pick = (text: Localized, locale: string) => (locale === 'zh' ? text.zh : text.en)

export function findTopicGuide(id: unknown): TopicGuide | null {
  return TOPIC_GUIDES.find((guide) => guide.id === id) || null
}

export function topicLabel(id: BlogTopicId, locale: string): string {
  const topic = BLOG_TOPICS.find((item) => item.id === id)!
  return locale === 'zh' ? topic.zhLabel : topic.label
}

/** Pages to offer beside an essay with these tags. */
export function topicGuideLinks(tags: unknown, locale: string) {
  const { topics } = blogTagKeys(tags)
  return TOPIC_GUIDES.filter((guide) => topics.has(guide.id)).map(({ id }) => ({
    path: `/topics/${id}`,
    label: topicLabel(id, locale),
  }))
}

/**
 * Lays essays (newest first) out as the guide orders them, each with its note. An essay tagged
 * with the topic but not placed in the guide yet joins a last, untitled section with its own
 * excerpt, so a new post shows up without an edit here.
 */
export function layOutTopicGuide<T extends { path: string; excerpt: string; keywords: string[] }>(
  guide: TopicGuide,
  entries: T[],
  locale: string,
): { title: string; entries: T[] }[] {
  const bySlug = new Map(entries.map((entry) => [entry.path.split('/').pop(), entry]))
  const placed = new Set<T>()
  const sections = guide.sections.map((section) => ({
    title: pick(section.title, locale),
    entries: section.essays.flatMap(({ slug, note }) => {
      const entry = bySlug.get(slug)
      if (!entry) return []
      placed.add(entry)
      return [{ ...entry, excerpt: pick(note, locale) }]
    }),
  }))
  const rest = entries.filter(
    (entry) => !placed.has(entry) && blogTagKeys(entry.keywords).topics.has(guide.id),
  )
  return [...sections, { title: '', entries: rest }].filter((section) => section.entries.length)
}
