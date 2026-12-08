import { seoData } from '../data'

const siteHost = new URL(seoData.mySite).hostname.replace(/^www\./, '')
const translatedSection =
  /^\/(?:$|(?:blogs|notes|learn|build|about|signal|videos|subscribe|categories|playbooks|start|drum)(?:\/|$))/

/** Keep authored links to this publication in the current copy of the site, including previews. */
export function siteContentLink(href: string, locale: string) {
  let path = href
  if (/^(?:https?:)?\/\//i.test(href)) {
    try {
      const url = new URL(href, seoData.mySite)
      if (url.hostname.replace(/^www\./, '') !== siteHost) return href
      path = url.pathname + url.search + url.hash
    } catch {
      return href
    }
  }
  if (locale === 'zh' && translatedSection.test(path.split(/[?#]/)[0])) {
    return path === '/' ? '/zh' : '/zh' + path
  }
  return path
}

/** Markdown treats absolute URLs as external before the portfolio resolves its own links. */
export function siteContentRel(href: string, destination: string, rel?: string) {
  if (!rel || href === destination || !/^(?:https?:)?\/\//i.test(href)) return rel
  const tokens = rel.split(/\s+/)
  if (tokens.some((token) => /^(ugc|sponsored)$/i.test(token))) return rel
  return tokens.filter((token) => token && token.toLowerCase() !== 'nofollow').join(' ') || undefined
}
