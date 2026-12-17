import { expect, test } from 'vitest'
import { fixture } from './fixture'
import { ConflictError, createClient, uploadName } from './github'

type Call = { url: string; init: RequestInit }
function fake(status: number, body: unknown = {}) {
  const calls: Call[] = []
  const fetchFn = (async (url: string, init: RequestInit) => {
    calls.push({ url, init })
    return new Response(status === 204 ? null : JSON.stringify(body), { status })
  }) as typeof fetch
  return { calls, client: createClient('tok', fetchFn) }
}
const b64 = (s: string) => Buffer.from(s, 'utf8').toString('base64')
const sent = (c: Call) => JSON.parse(c.init.body as string)

test('upload names are safe and unique', () => {
  expect(uploadName('My Art (1).PNG', 5)).toBe('5-my-art-1.jpg')
  expect(uploadName('a.jpg', 6)).not.toBe(uploadName('a.jpg', 7))
  expect(uploadName('🎨.jpg', 8)).toBe('8-image.jpg')
})

test('load reads the content branch, uncached, keeping non-ASCII text', async () => {
  const content = { ...fixture, name: '— Delhi ✓' }
  const { calls, client } = fake(200, { content: b64(JSON.stringify(content)), sha: 'a1' })
  expect(await client.load()).toEqual({ content, sha: 'a1' })
  expect(calls[0].url).toContain('/contents/content.json?ref=content')
  expect(calls[0].init.cache).toBe('no-store')
})

test('save writes to the content branch and returns the new sha', async () => {
  const content = { ...fixture, name: '— ✓' }
  const { calls, client } = fake(200, { content: { sha: 'b2' } })
  expect(await client.save(content, 'a1')).toBe('b2')
  expect(sent(calls[0])).toMatchObject({ branch: 'content', sha: 'a1' })
  expect(JSON.parse(Buffer.from(sent(calls[0]).content, 'base64').toString('utf8'))).toEqual(content)
})

test('save refuses invalid content without calling GitHub', async () => {
  const { calls, client } = fake(200)
  await expect(client.save({ ...fixture, pages: [] }, 'a1')).rejects.toThrow(/pages/)
  expect(calls).toHaveLength(0)
})

test('a changed file is reported as a conflict', async () => {
  for (const status of [409, 422]) {
    await expect(fake(status).client.save(fixture, 'old')).rejects.toBeInstanceOf(ConflictError)
  }
})

test('token problems are explained', async () => {
  await expect(fake(401).client.load()).rejects.toThrow(/token is invalid or expired/)
  await expect(fake(403).client.load()).rejects.toThrow(/token lacks access/)
  await expect(fake(404).client.latestRun()).rejects.toThrow(/token lacks access/)
})

test('upload and deploy call the right endpoints', async () => {
  const up = fake(201, {})
  expect(await up.client.upload('1-a.jpg', 'QUJD')).toBe('uploads/1-a.jpg')
  expect(sent(up.calls[0])).toMatchObject({ branch: 'content', content: 'QUJD' })
  const ok = fake(204)
  await ok.client.deploy()
  expect(ok.calls[0].url).toContain('/actions/workflows/deploy.yml/dispatches')
  expect(sent(ok.calls[0])).toEqual({ ref: 'main' })
  await expect(fake(422).client.deploy()).rejects.toThrow()
})

test('latestRun returns the newest deploy run, or null', async () => {
  const run = { status: 'completed', conclusion: 'success', html_url: 'u' }
  expect(await fake(200, { workflow_runs: [run] }).client.latestRun()).toEqual({ status: 'completed', conclusion: 'success', url: 'u' })
  expect(await fake(200, { workflow_runs: [] }).client.latestRun()).toBeNull()
})

test('a failed upload is not reported as a content conflict', async () => {
  const error = await fake(409).client.upload('1-a.jpg', 'QUJD').catch((e: Error) => e)
  expect(error).not.toBeInstanceOf(ConflictError)
  expect((error as Error).message).toMatch(/409/)
})

test('a missing content file is not blamed only on the token', async () => {
  await expect(fake(404).client.load()).rejects.toThrow(/content\.json not found/)
})

test('uploads can keep their extension', () => {
  expect(uploadName('Cat.GIF', 5, 'gif')).toBe('5-cat.gif')
})

test('lists and removes uploads on the content branch', async () => {
  const list = fake(200, [{ path: 'uploads/a.jpg', sha: 's', type: 'file' }])
  expect(await list.client.listUploads()).toEqual([{ path: 'uploads/a.jpg', sha: 's' }])
  expect(list.calls[0].url).toContain('/contents/uploads?ref=content')
  const del = fake(200)
  await del.client.remove('uploads/a.jpg', 's')
  expect(del.calls[0].init.method).toBe('DELETE')
  expect(sent(del.calls[0])).toMatchObject({ branch: 'content', sha: 's' })
})
