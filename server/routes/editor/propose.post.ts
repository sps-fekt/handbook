// Proposes an edited page: commits it to a new branch of the editor's fork and
// opens a pull request from it against the site's branch, as GitHub's own "edit
// this file" does. Always a fork, also for people who could push: the editor
// makes no branches in the repository. Body: { path, content, sha, title };
// no sha for a new file (a translation that didn't exist, page.get.ts).
export default defineEventHandler(async (event) => {
  const { user: { login }, secure } = await requireUserSession(event)
  const token = secure!.token
  const { path, content, sha, title } = await readBody(event)
  const file = contentFile(path)
  if (typeof content !== 'string' || typeof sha !== 'string') {
    throw createError({ statusCode: 400, statusMessage: 'Missing page content' })
  }
  const message = String(title || `Update ${file}`).slice(0, 200)
  const repo = githubRepo()
  const base = targetBranch()

  // The fork they have, or a new one.
  const fork = await github<{ full_name: string, owner: { login: string } }>(token, `/repos/${repo}/forks`, {
    method: 'POST',
    body: { default_branch_only: true },
  })

  // A new fork takes a few seconds to appear, hence the retries.
  const { object } = await github<{ object: { sha: string } }>(token, `/repos/${repo}/git/ref/heads/${base}`)
  const branch = `edit/${login}-${Date.now().toString(36)}`
  await github(token, `/repos/${fork.full_name}/git/refs`, {
    method: 'POST',
    body: { ref: `refs/heads/${branch}`, sha: object.sha },
    retry: 9,
    retryDelay: 2000,
    retryStatusCodes: [404, 409, 422],
  })

  // With the page's sha as loaded, GitHub refuses (409) if it has changed since;
  // without one, if the file has appeared since (422).
  await github(token, `/repos/${fork.full_name}/contents/${file}`, {
    method: 'PUT',
    body: { message, branch, ...(sha ? { sha } : {}), content: Buffer.from(content, 'utf8').toString('base64') },
  })

  const proposed = `Proposed in the page editor by @${login}.`
  const pull = await github<{ html_url: string, number: number }>(token, `/repos/${repo}/pulls`, {
    method: 'POST',
    body: { title: message, head: `${fork.owner.login}:${branch}`, base, body: proposed, maintainer_can_modify: true },
  })

  // The site previews a fork's pull request once a maintainer adds the
  // preview:enabled label (comark-docs): the page's preview for them, at
  // /<lang>/pr/<number>?file=… (app/pages/pr/[number].vue). Without the link
  // it's still a proposal, so a failure here isn't one of proposing.
  const site = getRequestURL(event, { xForwardedHost: true, xForwardedProto: true }).origin
  const preview = `${site}/${path.split('/')[0]}/pr/${pull.number}?file=${path}.md`
  await github(token, `/repos/${repo}/pulls/${pull.number}`, {
    method: 'PATCH',
    body: { body: `${proposed}\n\n[Preview on the site](${preview}), once labelled \`preview:enabled\`.` },
  }).catch(() => {})

  return { url: pull.html_url, number: pull.number }
})
