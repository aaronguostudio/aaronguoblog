import { defineCollection, defineContentConfig, z } from '@nuxt/content'

// Read by the pages for social previews, so it stays a top-level field.
const articleSchema = z.object({ ogImage: z.string().optional() })

const noteSchema = z.object({
  date: z.string(),
  summary: z.string(),
  hook: z.string(),
  image: z.string().optional(),
  socialImage: z.string().optional(),
  alt: z.string().optional(),
  topics: z.array(z.string()).default([]),
  published: z.boolean().default(false),
  featured: z.boolean().default(false),
  number: z.number().int().positive().optional(),
  translationKey: z.string().optional(),
})

const conceptNeighborSchema = z.object({
  name: z.string(),
  fullName: z.string(),
  category: z.string(),
  summary: z.string(),
  slug: z.string().optional(),
})

const conceptSourceSchema = z.object({
  title: z.string(),
  url: z.string(),
})

const learnConceptSchema = z.object({
  date: z.string(),
  updated: z.string(),
  title: z.string(),
  fullName: z.string(),
  shortName: z.string(),
  description: z.string(),
  mentalModel: z.string(),
  domain: z.string(),
  domainKey: z.string(),
  tags: z.array(z.string()).default([]),
  maturity: z.string().default('growing'),
  published: z.boolean().default(false),
  featured: z.boolean().default(false),
  translationKey: z.string(),
  interaction: z.string().optional(),
  socialImage: z.string().optional(),
  socialImageAlt: z.string().optional(),
  cardImage: z.string().optional(),
  cardImageAlt: z.string().optional(),
  neighbors: z.array(conceptNeighborSchema).default([]),
  sources: z.array(conceptSourceSchema).default([]),
})

export default defineContentConfig({
  collections: {
    content: defineCollection({ type: 'page', source: '**/*.md', schema: articleSchema }),
    en: defineCollection({ type: 'page', source: 'blogs/en/*.md', schema: articleSchema }),
    zh: defineCollection({ type: 'page', source: 'blogs/zh/*.md', schema: articleSchema }),
    projectsEn: defineCollection({ type: 'page', source: 'projects/en/*.md' }),
    projectsZh: defineCollection({ type: 'page', source: 'projects/zh/*.md' }),
    notesEn: defineCollection({
      type: 'page',
      source: { include: 'notes/en/*.md', prefix: '/notes' },
      schema: noteSchema,
    }),
    notesZh: defineCollection({
      type: 'page',
      source: { include: 'notes/zh/*.md', prefix: '/zh/notes' },
      schema: noteSchema,
    }),
    learnEn: defineCollection({
      type: 'page',
      source: { include: 'learn/en/*.md', prefix: '/learn' },
      schema: learnConceptSchema,
    }),
    learnZh: defineCollection({
      type: 'page',
      source: { include: 'learn/zh/*.md', prefix: '/zh/learn' },
      schema: learnConceptSchema,
    }),
  },
})
