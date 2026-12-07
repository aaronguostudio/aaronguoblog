import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const home = readFileSync(new URL('../pages/index.vue', import.meta.url), 'utf8')
const notes = readFileSync(new URL('../components/main/notes.vue', import.meta.url), 'utf8')
const writing = readFileSync(new URL('../components/main/writing.vue', import.meta.url), 'utf8')

describe('personal portfolio homepage', () => {
  it('places the introduction, selected work, writing and notes in reading order', () => {
    const sections = [...home.matchAll(/<Main(Hero|Build|Writing|Notes)\b/g)].map((match) => match[1])
    expect(sections).toEqual(['Hero', 'Build', 'Writing', 'Notes'])
  })

  it('links each visible note to its text and displays its date without a carousel', () => {
    expect(notes).toContain('localePath(note.path)')
    expect(notes).toContain('note.title')
    expect(notes).toContain(':datetime="note.date"')
    expect(notes).not.toContain('aria-roledescription="carousel"')
    expect(notes).not.toContain('setInterval')
  })

  it('links dated articles and their archive from the writing section', () => {
    expect(writing).toContain('localePath(post.path)')
    expect(writing).toContain('post.title')
    expect(writing).toContain('<time')
    expect(writing).toContain("localePath('/blogs')")
  })
})
