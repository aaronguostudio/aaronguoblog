import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const root = process.cwd()

describe('Writing filters', () => {
  const writingPage = readFileSync(join(root, 'pages', 'blogs', 'index.vue'), 'utf8')
  const notesPage = readFileSync(join(root, 'pages', 'notes', 'index.vue'), 'utf8')
  const englishLocale = JSON.parse(readFileSync(join(root, 'i18n', 'locales', 'en-US.json'), 'utf8'))
  const chineseLocale = JSON.parse(readFileSync(join(root, 'i18n', 'locales', 'zh-CN.json'), 'utf8'))

  it('shows the type, search and topic controls in the page instead of a drawer', () => {
    expect(writingPage).not.toContain('isMobileFilterPanelOpen')
    expect(writingPage).not.toContain('role="dialog"')
    expect(writingPage).toContain('class="wr-segment" role="group"')
    expect(writingPage).toContain(':aria-pressed="selectedType === option.value"')
    expect(writingPage).toContain(':aria-pressed="selectedTopic === topic.id"')
    expect(writingPage).toContain('type="search"')
    expect(writingPage).toContain('role="status"')
  })

  it('keeps the filters in the URL so a filtered list can be shared', () => {
    expect(writingPage).toContain('parseWritingType(route.query.type)')
    expect(writingPage).toContain('route.query.categories')
  })

  it('keeps the search placeholder localized', () => {
    expect(englishLocale.blogs.searchPlaceholder).toBe('Search essays and notes')
    expect(chineseLocale.blogs.searchPlaceholder).toBe('搜索文章和手记')
  })

  it('removes the notes published-count badge from the archive header', () => {
    expect(notesPage).not.toContain("t('notes.count'")
    expect(notesPage).not.toContain('notes.length })')
  })
})
