// Proposes edited pages: commits them to a new branch of the editor's fork and
// opens a pull request from it against the site's branch, as GitHub's own "edit
// this file" does, and named as it names them: the branch <login>-patch-<n>,
// the commit "Update <file name>" unless they summed the change up. Always a
// fork, also for people who could push: the editor makes no branches in the
// repository. Body: { files: [{ path, content, sha }], title },
// a page, or a Czech page and its translation (a commit each, in that order, so
// the translation counts as up to date); no sha for a new file (a translation
// that didn't exist, page.get.ts).
export default defineEventHandler(async (event) => {
  const { user: { login }, secure } = await requireUserSession(event)
  const token = secure!.token
  const { files, title } = await readBody(event)
  if (!Array.isArray(files) || !files.length || files.length > 4) {
    throw createError({ statusCode: 400, statusMessage: 'Missing page content' })
  }
  const pages = files.map((page: unknown) => {
    const { path, content, sha } = (page ?? {}) as Record<string, unknown>
    if (typeof content !== 'string' || typeof sha !== 'string') {
      throw createError({ statusCode: 400, statusMessage: 'Missing page content' })
    }
    return { path: path as string, file: contentFile(path), content, sha }
  })
  if (new Set(pages.map(({ file }) => file)).size !== pages.length) {
    throw createError({ statusCode: 400, statusMessage: 'A page twice' })
  }
  const message = String(title || `Update ${pages[0]!.file.split('/').pop()}`).slice(0, 200)
  const repo = githubRepo()
  const base = targetBranch()

  // The fork they have, or a new one.
  const fork = await github<{ full_name: string, owner: { login: string } }>(token, `/repos/${repo}/forks`, {
    method: 'POST',
    body: { default_branch_only: true },
  })

  // The next <login>-patch-<n> the fork doesn't have (none yet in a new one).
  const patches = await github<{ ref: string }[]>(token, `/repos/${fork.full_name}/git/matching-refs/heads/${login}-patch-`).catch(() => [])
  const branch = `${login}-patch-${Math.max(0, ...patches.map(({ ref }) => Number(ref.match(/-patch-(\d+)$/)?.[1] ?? 0))) + 1}`

  // A new fork takes a few seconds to appear, hence the retries.
  const { object } = await github<{ object: { sha: string } }>(token, `/repos/${repo}/git/ref/heads/${base}`)
  await github(token, `/repos/${fork.full_name}/git/refs`, {
    method: 'POST',
    body: { ref: `refs/heads/${branch}`, sha: object.sha },
    retry: 9,
    retryDelay: 2000,
    retryStatusCodes: [404, 409, 422],
  })

  // With the page's sha as loaded, GitHub refuses (409) if it has changed since;
  // without one, if the file has appeared since (422).
  for (const { file, content, sha } of pages) {
    await github(token, `/repos/${fork.full_name}/contents/${file}`, {
      method: 'PUT',
      body: { message, branch, ...(sha ? { sha } : {}), content: Buffer.from(content, 'utf8').toString('base64') },
    })
  }

  const pull = await github<{ html_url: string, number: number }>(token, `/repos/${repo}/pulls`, {
    method: 'POST',
    body: { title: message, head: `${fork.owner.login}:${branch}`, base, maintainer_can_modify: true },
  })

  // The site previews a fork's pull request once a maintainer adds the
  // preview:enabled label (comark-docs): the pages' previews for them, at
  // /<lang>/pr/<number>?file=… (app/pages/pr/[number].vue). Without the links
  // it's still a proposal, so a failure here isn't one of proposing.
  const site = getRequestURL(event, { xForwardedHost: true, xForwardedProto: true }).origin
  const previews = pages.map(({ path }) => `[${path}](${site}/${path.split('/')[0]}/pr/${pull.number}?file=${path}.md)`)
  await github(token, `/repos/${repo}/pulls/${pull.number}`, {
    method: 'PATCH',
    body: { body: `Preview on the site, once labelled \`preview:enabled\`: ${previews.join(' · ')}` },
  }).catch(() => {})

  return { url: pull.html_url, number: pull.number }
})
