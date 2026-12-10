import { describe, expect, it } from 'vitest'
import { lowercaseRedirectTarget } from '../server/utils/lowercase-redirect'

describe('lowercase page URLs', () => {
  it('sends mixed-case page paths to the lowercase canonical path in one hop', () => {
    expect(lowercaseRedirectTarget('/About')).toBe('/about')
    expect(lowercaseRedirectTarget('/BLOGS/')).toBe('/blogs')
    expect(lowercaseRedirectTarget('/zh/About', '?utm_source=x')).toBe('/zh/about?utm_source=x')
    expect(lowercaseRedirectTarget('/Blogs/Pqc-Explained')).toBe('/blogs/pqc-explained')
  })

  it('leaves lowercase paths, files, framework paths and API routes alone', () => {
    for (const path of [
      '/',
      '/about',
      '/zh/blogs/pqc-explained',
      '/riemann/Zeros.html',
      '/blogs-img/Cover.webp',
      '/_nuxt/Abc123.js',
      '/__og-image__/image/About/og.png',
      '/_vercel/image',
      '/api/Signal',
    ]) {
      expect(lowercaseRedirectTarget(path), path).toBeNull()
    }
  })
})
