// The comark-docs layer's previews (/pr/12/cs/…, /tree/<branch>/…, /blob/<sha>/…)
// have no language prefix, and Nuxt UI's links add one to every path that lacks
// it (as @nuxtjs/i18n's localePath does): in a preview, the page's links lead to
// /en/pr/12/cs/…. This takes them back. Not /cs/pr/12?file=…, the editor's
// preview of one page (pages/pr/[number].vue).
export default defineNuxtRouteMiddleware((to) => {
  if (to.query.file) return
  const preview = to.fullPath.match(/^\/(?:cs|en)(\/(?:pr|tree|blob)\/.+)$/)?.[1]
  if (preview) return navigateTo(preview, { redirectCode: 301 })
})
