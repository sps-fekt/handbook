import type { NavigationItem } from 'comark-content'

// A content file's page: cs/2.studies/3.tips-and-tricks(.md) is /cs/studies/tips-and-tricks.
export function filePage(file: string) {
  return `/${file}`.replace(/\.md$/, '').replace(/\/\d+\./g, '/').replace(/\/index$/, '')
}

// Every page of the site: both homepages, and every
// page in the navigation. Sections (page: false, e.g. /en/studies) are left
// out: they only redirect to their first page.
// Used by the language switch (LanguageSwitch.vue) and for offline use (plugins/offline.client.ts).
export function pagePaths(navigation: NavigationItem[]) {
  const paths = new Set(['/cs', '/en'])
  const walk = (items: NavigationItem[]) => items.forEach((item) => {
    if (item.page !== false) paths.add(item.path)
    if (item.children) walk(item.children)
  })
  walk(navigation)
  return paths
}
