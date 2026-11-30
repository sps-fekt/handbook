// What changed in the Czech page since its translation was last updated
// (?path=en/2.studies/3.tips-and-tricks), for the editor to show beside the
// translation (app/components/EditorChanges.vue): the Czech page then (at the
// translation's latest commit, from Lunaria: server/utils/translations.ts) and
// now (on the site's branch, as the editor reads pages: page.get.ts), read from
// GitHub with the site's token. For an up-to-date translation too (upToDate),
// the Czech page beside it: unchanged, or changed only by commits Lunaria
// leaves out ("fix typo", lunaria-ignore: lunaria.config.ts). null for a page
// without a translation.
export default defineEventHandler(async (event) => {
  const file = contentFile(getQuery(event).path)
  const entry = (await translationStatus()).find(({ localizations }) => localizations.some((loc) => loc.path === file))
  const translation = entry?.localizations.find((loc) => loc.path === file)
  setResponseHeader(event, 'Cache-Control', 'no-store')
  if (!entry || !translation?.git || !['outdated', 'up-to-date'].includes(translation.status)) return null

  const since = translation.git.latestTrackedCommit
  const read = (path: string, ref: string) => github<{ content: string }>(githubToken(), `/repos/${githubRepo()}/contents/${path}`, { query: { ref } })
    .then(({ content }) => Buffer.from(content, 'base64').toString('utf8'))
  // Where the Czech page was then: it may have moved since (all of them did,
  // under content/cs/), which the compare finds as git does. A page it doesn't
  // list hasn't changed; up to 300 files are listed, so past that one is read.
  type Compare = { files?: { filename: string, previous_filename?: string, status: string }[] }
  const [{ files = [] }, after] = await Promise.all([
    github<Compare>(githubToken(), `/repos/${githubRepo()}/compare/${since.hash}...${targetBranch()}`, { query: { per_page: 1 } }),
    read(entry.source.path, targetBranch()),
  ])
  const change = files.find(({ filename }) => filename === entry.source.path)
  const before = !change && files.length < 300
    ? after
    : change?.status === 'added'
      ? ''
      : await read(change?.previous_filename ?? entry.source.path, since.hash).catch((error) => {
        if (error.statusCode === 404) return ''
        throw error
      })
  return { since, before, after, upToDate: translation.status === 'up-to-date' }
})
