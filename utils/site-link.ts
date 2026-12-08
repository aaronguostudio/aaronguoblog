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
