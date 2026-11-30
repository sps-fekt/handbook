import { createContentClient } from 'comark-content/client'
import { useDocsContent as useLayerContent } from '../../node_modules/comark-docs/app/composables/useDocsContent'

type ActiveContent = ReturnType<typeof useLayerContent>['value']

// The layer's content for the current route (comark-docs/app/composables/), and
// one more: a pull request's version of one page, as a pull request from the
// editor links to it: /cs/pr/12?file=cs/2.studies/3.tips-and-tricks.md (pages/pr/[number].vue).
// Its links aren't prefixed (routeBase ''), so they lead to the site as it is.
const clients = new Map<string, ActiveContent['client']>()

export function useDocsContent() {
  const route = useRoute()
  const layer = useLayerContent()
  return computed<ActiveContent>(() => {
    const number = route.path.match(/^\/[a-z]{2}\/pr\/(\d+)\/?$/)?.[1]
    const file = route.query.file
    if (!number || typeof file !== 'string') return layer.value
    const apiBase = `/api/content/pr/${number}`
    if (!clients.has(apiBase)) clients.set(apiBase, createContentClient({ basePath: apiBase, fetch: $fetch }))
    return { mode: 'pr', ref: number, routeBase: '', apiBase, path: filePage(file), client: clients.get(apiBase)! }
  })
}
