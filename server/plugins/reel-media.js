import { fileURLToPath } from 'node:url'
import { resolve } from 'node:path'
import { defineEventHandler, fromNodeMiddleware } from 'h3'
import serveStatic from 'serve-static'

// Handle the reel before Nitro 2.11's Node static handler, which sends the whole MP4
// for a browser's two-byte range probe. A CDN can serve the same public URLs directly.
export default function serveReelMedia(nitro) {
  let serve
  nitro.h3App.stack.unshift({
    route: '/portfolio/reel/',
    match: (path, event) =>
      ['GET', 'HEAD'].includes(event.method) && /^\/?[a-z0-9-]+\.mp4(?:\?|$)/.test(path),
    handler: defineEventHandler((event) => {
      if (!serve) {
        // The Node entrypoint sets its output URL after Nitro initializes its plugins.
        const root = import.meta.dev
          ? resolve('public/portfolio/reel')
          : fileURLToPath(new URL('../public/portfolio/reel/', import.meta.url))
        serve = fromNodeMiddleware(
          serveStatic(root, {
            index: false,
            redirect: false,
            setHeaders: (response) => response.setHeader('Content-Type', 'video/mp4'),
          }),
        )
      }
      return serve(event)
    }),
  })
}
