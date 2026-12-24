import { definePlugin } from 'nitro'

export default definePlugin((nitro) => {
  nitro.hooks.hook('sitemap:resolved', ({ urls }) => {
    for (const page of urls) {
      for (const image of page.images ?? []) {
        // Prerender discovery reads HTML src attributes. XML serialization will escape them again.
        image.loc = String(image.loc).replaceAll('&amp;', '&')
      }
    }
  })
})
