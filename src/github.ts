import { parseContent, type Content } from './content'

export const REPO = 'nilaysriv/nilaysriv.github.io'
export const BRANCH = 'content'
const API = `https://api.github.com/repos/${REPO}`

export class ConflictError extends Error {}

export function uploadName(original: string, now: number, ext = 'jpg'): string {
  const base = original.replace(/\.[^.]*$/, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
  return `${now}-${base || 'image'}.${ext}`
}

function encode(text: string): string {
  let binary = ''
  for (const byte of new TextEncoder().encode(text)) binary += String.fromCharCode(byte)
  return btoa(binary)
}

const decode = (base64: string) => new TextDecoder().decode(Uint8Array.from(atob(base64), (c) => c.charCodeAt(0)))

export function createClient(token: string, fetchFn: typeof fetch = fetch.bind(globalThis)) {
  async function call(path: string, init: RequestInit = {}, ifMissing?: unknown) {
    const res = await fetchFn(API + path, {
      ...init,
      cache: 'no-store',
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json' },
    })
    if (res.status === 401) throw new Error('GitHub: token is invalid or expired')
    if (res.status === 404 && ifMissing !== undefined) return ifMissing
    if (res.status === 404 && !init.method && path.startsWith('/contents/content.json')) {
      throw new Error(`GitHub: content.json not found on the ${BRANCH} branch (or the token cannot see ${REPO}).`)
    }
    if (res.status === 403 || res.status === 404) {
      throw new Error(`GitHub: token lacks access (${res.status}). It needs Contents and Actions read/write on ${REPO}.`)
    }
    if (path === '/contents/content.json' && init.method === 'PUT' && (res.status === 409 || res.status === 422)) {
      throw new ConflictError('GitHub: content changed since it was loaded. Copy your changes, then reload.')
    }
    if (!res.ok) throw new Error(`GitHub: HTTP ${res.status}`)
    return res.status === 204 ? null : res.json()
  }

  const put = (path: string, message: string, content: string, sha?: string) =>
    call(`/contents/${path}`, { method: 'PUT', body: JSON.stringify({ message, content, sha, branch: BRANCH }) })

  return {
    async load(): Promise<{ content: Content; sha: string }> {
      const file = await call(`/contents/content.json?ref=${BRANCH}`)
      return { content: parseContent(JSON.parse(decode(file.content))), sha: file.sha }
    },
    async save(content: Content, sha: string): Promise<string> {
      const valid = parseContent(content)
      const res = await put('content.json', 'content: update from admin', encode(JSON.stringify(valid, null, 2) + '\n'), sha)
      return res.content.sha
    },
    async upload(name: string, base64: string): Promise<string> {
      await put(`uploads/${name}`, `content: upload ${name}`, base64)
      return `uploads/${name}`
    },
    async listUploads(): Promise<{ path: string; sha: string }[]> {
      const files: { path: string; sha: string; type: string }[] = await call(`/contents/uploads?ref=${BRANCH}`, {}, [])
      return files.filter((f) => f.type === 'file').map(({ path, sha }) => ({ path, sha }))
    },
    async remove(path: string, sha: string): Promise<void> {
      await call(`/contents/${path}`, { method: 'DELETE', body: JSON.stringify({ message: `content: remove unused ${path}`, sha, branch: BRANCH }) })
    },
    async deploy(): Promise<void> {
      await call('/actions/workflows/deploy.yml/dispatches', { method: 'POST', body: JSON.stringify({ ref: 'main' }) })
    },
    async latestRun(): Promise<{ status: string; conclusion: string | null; url: string } | null> {
      const run = (await call('/actions/workflows/deploy.yml/runs?per_page=1')).workflow_runs[0]
      return run ? { status: run.status, conclusion: run.conclusion, url: run.html_url } : null
    },
  }
}

export type Client = ReturnType<typeof createClient>
