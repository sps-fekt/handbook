<!-- The layer's app root (comark-docs/app/app.vue) with the UI in the page's
     language (@nuxtjs/i18n): Nuxt UI's labels via UApp's locale
     and the site name in the title, the footer left out under the editor, and
     the navigation reloaded for a pull request's preview. The rest is the
     layer's unchanged. -->
<script setup lang="ts">
import type { NavigationItem } from 'comark-content'
import { useRoute } from 'vue-router'
import { cs, en } from '@nuxt/ui/locale'

const { docs, seo } = useAppConfig()
const { locale, t } = useI18n()
const uiLocale = computed(() => (locale.value === 'cs' ? cs : en))

const content = useDocsContent()
const route = useRoute()
const editingFile = computed(() => /^\/[a-z]{2}\/editor\/?$/.test(route.path) && !!route.query.file)

// Watching the content's source, not its routeBase as the layer does: the
// editor's preview of a pull request has none (composables/useDocsContent.ts).
const { data: navigation } = await useAsyncData('navigation', () => content.value.client.navigation(), {
  watch: [() => content.value.apiBase],
})

// Client-only: an SSR value gets baked into the page's ISR entry and would pin search to a stale commit.
const { data: sha } = useAsyncData(
  () => `content-head:${content.value.apiBase}`,
  () =>
    $fetch<{ sha: string | null }>(`${content.value.apiBase}/head`)
      .then(({ sha }) => sha)
      .catch((error) => {
        console.error('[search] could not resolve the content head', error)
        return null
      }),
  { server: false, watch: [() => content.value.apiBase] }
)

const nuxtApp = useNuxtApp()
const navTree = computed<NavigationItem[]>(() => prefixNavigation(navigation.value ?? [], content.value.routeBase))
const resolveNavigationLayout = () => {
  return resolveRouteLayout(navigation.value, route, content.value.routeBase ? content.value.path : route.path)
}
const navigationLayout = ref(resolveNavigationLayout())
onNuxtReady(() => {
  nuxtApp.hook('page:finish', () => {
    navigationLayout.value = resolveNavigationLayout()
  })
})

useHead({
  meta: [{ name: 'viewport', content: 'width=device-width, initial-scale=1' }],
  link: [
    { rel: 'icon', href: '/favicon.ico' },
    {
      rel: 'alternate',
      type: 'application/rss+xml',
      title: docs?.rss?.title || seo?.siteName,
      href: '/rss.xml',
    },
  ],
})

useSeoMeta({
  titleTemplate: () => `%s | ${t('siteName')}`,
  ogSiteName: () => t('siteName'),
  twitterCard: 'summary_large_image',
})

provide('navigation', navTree)
provide('layout', navigationLayout)
provide('sha', sha)

const historyOpen = useVersionHistory()

const { assistant } = useAppConfig()

defineShortcuts({
  // Disabled `d` for now as it prevents the playground editor to work with the `d` letter
  // 'd': () => (colorMode.preference = colorMode.value === 'dark' ? 'light' : 'dark'),
  'g-h': () => (historyOpen.value = !historyOpen.value),
})
</script>

<template>
  <UApp :locale="uiLocale">
    <NuxtPwaManifest />
    <NuxtLoadingIndicator
      :height="2"
      color="var(--ui-text-highlighted)"
    />

    <div class="flex">
      <div class="flex-1 min-w-0">
        <AppHeader />

        <UMain>
          <Suspense>
            <LayoutsPage v-if="navigationLayout === 'page'">
              <NuxtPage />
            </LayoutsPage>
            <LayoutsDocs v-else-if="navigationLayout === 'docs'">
              <NuxtPage />
            </LayoutsDocs>
            <NuxtPage v-else />
          </Suspense>
        </UMain>

        <!-- Not under the editor's panes, which fill the window. -->
        <AppFooter v-if="!editingFile" />
      </div>

      <ClientOnly>
        <LazyAssistantChat v-if="assistant?.enabled" />
      </ClientOnly>
    </div>

    <ClientOnly>
      <AppSearch :navigation="navTree" />
      <LazyVersionHistory />
    </ClientOnly>
  </UApp>
</template>
