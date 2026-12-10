import { lowercaseRedirectTarget } from '../utils/lowercase-redirect'

// One permanent hop from a mixed-case page URL to its lowercase canonical address.
export default defineEventHandler((event) => {
  const url = getRequestURL(event)
  const target = lowercaseRedirectTarget(url.pathname, url.search)
  if (target) return sendRedirect(event, target, 301)
})
