import { defineHandler, sendRedirect } from 'nuxt/server'
import { lowercaseRedirectTarget } from '../utils/lowercase-redirect'

// One permanent hop from a mixed-case page URL to its lowercase canonical address.
export default defineHandler((event) => {
  const target = lowercaseRedirectTarget(event.url.pathname, event.url.search)
  if (target) return sendRedirect(event, target, 301)
})
