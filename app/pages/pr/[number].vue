<!-- A pull request's version of one page, as a pull request from the editor
     links to it (server/routes/editor/propose.post.ts):
     /cs/pr/12?file=cs/2.studies/3.tips-and-tricks.md, like /cs/editor?file=….
     A fork's pull request, as the editor's are, shows once a maintainer adds
     the preview:enabled label. The layer's docs page renders it, from the pull
     request's content (composables/useDocsContent.ts). Without a file, /cs/pr/12
     is the layer's /pr/12, the whole pull request (middleware/previews.global.ts).
     In development Nuxt warns (E1007) that the layer page's definePageMeta runs
     here: it isn't the route's own page in this one; in a build it does nothing. -->
<script setup lang="ts">
import DocsPage from '../../../node_modules/comark-docs/app/pages/[...slug].vue'

definePageMeta({ layout: 'docs' })

if (useDocsContent().value.mode !== 'pr') {
  throw createError({ statusCode: 404, statusMessage: 'Page not found', fatal: true })
}
</script>

<template>
  <DocsPage />
</template>
