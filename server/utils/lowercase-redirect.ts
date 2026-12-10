// Page routes are lowercase. A mixed-case request such as /About or /BLOGS/ would otherwise render
// the page again with a canonical that points at the mixed-case URL, so search engines could index
// the same page under several addresses. Files (anything with an extension), framework paths
// (/_nuxt, /__og-image__, /_vercel) and API routes keep their exact names.
export function lowercaseRedirectTarget(pathname: string, search = ''): string | null {
  if (!/[A-Z]/.test(pathname)) return null
  if (pathname.startsWith('/_') || pathname.startsWith('/api/')) return null
  if (/\.[a-z0-9]+$/i.test(pathname)) return null
  const path = pathname.toLowerCase().replace(/\/+$/, '') || '/'
  return path + search
}
