// What changed in the Czech page since its translation was last updated
// (?path=en/2.studies/3.tips-and-tricks), for the editor to show beside the
// translation (app/components/EditorChanges.vue): the Czech page then (at the
// translation's latest commit, from Lunaria: server/utils/translations.ts) and
// now (on the site's branch, as the editor reads pages: page.get.ts), read from
// GitHub with the site's token. null for a translation that isn't outdated.
export default defineEventHandler(async (event) => {
  const file = contentFile(getQuery(event).path)
  const entry = (await translationStatus()).find(({ localizations }) => localizations.some((loc) => loc.path === file))
  const translation = entry?.localizations.find((loc) => loc.path === file)
  setResponseHeader(event, 'Cache-Control', 'no-store')
  if (!entry || translation?.status !== 'outdated' || !translation.git) return null

  const since = translation.git.latestTrackedCommit
  const read = (ref: string) => github<{ content: string }>(githubToken(), `/repos/${githubRepo()}/contents/${entry.source.path}`, { query: { ref } })
    .then(({ content }) => Buffer.from(content, 'base64').toString('utf8'))
  const [before, after] = await Promise.all([
    // A Czech page that didn't exist yet then (moved since): all of it is new.
    read(since.hash).catch((error) => {
      if (error.statusCode === 404) return ''
      throw error
    }),
    read(targetBranch()),
  ])
  return { since, before, after }
})
