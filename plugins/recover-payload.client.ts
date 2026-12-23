export default defineNuxtPlugin(({ payload, hooks }) => {
  if (!payload.serverRendered || payload.error || Object.keys(payload.data).length) return
  // Each server-side useAsyncData call leaves a key in the inline error map,
  // even on success. A page without any such reads can legitimately be empty.
  if (
    !Object.keys(payload._errors).length ||
    !document.getElementById('__NUXT_DATA__')?.dataset.src
  )
    return

  // Vue has already selected hydration. Without the extracted data, Nuxt would
  // defer uncached reads until beforeMount, after detail pages check for a 404.
  // Let their existing await useAsyncData() calls finish the reads first.
  payload.serverRendered = false
  hooks.hookOnce('app:suspense:resolve', () => {
    payload.serverRendered = true
  })
})
