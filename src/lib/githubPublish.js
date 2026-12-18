const API_BASE = 'https://api.github.com'

export const DEFAULT_GITHUB_CONFIG = {
  owner: 'bribubub',
  repo: 'bribubub.github.io',
  branch: 'main',
}

export function uint8ToBase64(bytes) {
  let binary = ''
  const chunkSize = 0x8000
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize)
    binary += String.fromCharCode.apply(null, slice)
  }
  return btoa(binary)
}

export function utf8ToBase64(text) {
  const encoder = new TextEncoder()
  return uint8ToBase64(encoder.encode(text))
}

async function ghFetch(path, token, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${token}`,
      'X-GitHub-Api-Version': '2022-11-28',
      ...(options.headers || {}),
    },
  })
  const text = await res.text()
  let data = null
  try {
    data = text ? JSON.parse(text) : null
  } catch {
    data = { message: text }
  }
  if (!res.ok) {
    const msg = data?.message || `GitHub API error (${res.status})`
    throw new Error(msg)
  }
  return data
}

export async function verifyGitHubToken(token, config = DEFAULT_GITHUB_CONFIG) {
  const cleanToken = (token || '').trim()
  if (!cleanToken) throw new Error('Token GitHub wajib diisi.')

  const repoInfo = await ghFetch(`/repos/${config.owner}/${config.repo}`, cleanToken)
  if (!repoInfo?.permissions?.push) {
    throw new Error(
      `Token valid, tetapi tidak memiliki izin push (Contents: Read & Write) ke ${config.owner}/${config.repo}.`,
    )
  }

  let user = null
  try {
    user = await ghFetch('/user', cleanToken)
  } catch {
    // Fine-grained PATs scoped to a single repo may not include user profile access
  }

  return {
    ok: true,
    repoFullName: repoInfo.full_name,
    defaultBranch: repoInfo.default_branch,
    login: user?.login || config.owner,
    avatarUrl: user?.avatar_url || '',
  }
}

/**
 * Commit and push multiple files (portfolio.db, portfolioData.json, and any uploaded images)
 * in a single atomic commit using the GitHub Git Data API.
 */
export async function publishToGitHub({
  token,
  config = DEFAULT_GITHUB_CONFIG,
  files, // [{ path: 'public/portfolio.db', base64: '...' }, ...]
  message = 'chore(cms): update portfolio via /admin',
}) {
  const cleanToken = (token || '').trim()
  if (!cleanToken) throw new Error('Belum login dengan GitHub Token.')

  const base = `/repos/${config.owner}/${config.repo}`
  const refData = await ghFetch(`${base}/git/ref/heads/${encodeURIComponent(config.branch)}`, cleanToken)
  const latestCommitSha = refData.object.sha

  const commitData = await ghFetch(`${base}/git/commits/${latestCommitSha}`, cleanToken)
  const baseTreeSha = commitData.tree.sha

  const treeEntries = []
  for (const file of files) {
    const cleanPath = file.path.replace(/^\/+/, '')
    const blob = await ghFetch(`${base}/git/blobs`, cleanToken, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        content: file.base64,
        encoding: 'base64',
      }),
    })
    treeEntries.push({
      path: cleanPath,
      mode: '100644',
      type: 'blob',
      sha: blob.sha,
    })
  }

  const newTree = await ghFetch(`${base}/git/trees`, cleanToken, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      base_tree: baseTreeSha,
      tree: treeEntries,
    }),
  })

  const newCommit = await ghFetch(`${base}/git/commits`, cleanToken, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      message,
      tree: newTree.sha,
      parents: [latestCommitSha],
    }),
  })

  await ghFetch(`${base}/git/refs/heads/${encodeURIComponent(config.branch)}`, cleanToken, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      sha: newCommit.sha,
      force: false,
    }),
  })

  return {
    ok: true,
    commitSha: newCommit.sha,
    commitUrl: `https://github.com/${config.owner}/${config.repo}/commit/${newCommit.sha}`,
  }
}

export async function getLatestWorkflowStatus({ token, config = DEFAULT_GITHUB_CONFIG, commitSha }) {
  try {
    const data = await ghFetch(
      `/repos/${config.owner}/${config.repo}/actions/runs?branch=${encodeURIComponent(config.branch)}&per_page=5`,
      token,
    )
    const run =
      (commitSha && data.workflow_runs?.find((r) => r.head_sha === commitSha)) ||
      data.workflow_runs?.[0]
    if (!run) return null
    return {
      id: run.id,
      name: run.name,
      status: run.status, // queued | in_progress | completed
      conclusion: run.conclusion, // success | failure | null
      htmlUrl: run.html_url,
    }
  } catch {
    return null
  }
}
