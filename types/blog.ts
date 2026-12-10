export interface BlogPost {
  title: string
  date: string
  /** Date of the last real revision, e.g. "18th Oct 2026". Drives "Updated", dateModified and lastmod. */
  updated?: string
  author?: string
  description: string
  image: string
  alt: string
  ogImage: string
  category?: string
  categories?: string[]
  tags: string[]
  topics?: string[]
  published: boolean
  featured?: boolean
  youtube?: string
  audio?: string
}
