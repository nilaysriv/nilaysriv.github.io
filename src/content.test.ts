import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { isSafeUrl, parseContent, readDraft } from './content'
import { fixture, home, theme } from './fixture'

const withPages = (pages: unknown[]) => ({ name: 'x', theme, pages })

test('allows only http, https and mailto links', () => {
  expect(isSafeUrl('https://github.com/nilaysriv')).toBe(true)
  expect(isSafeUrl('mailto:a@b.co')).toBe(true)
  expect(isSafeUrl('javascript:alert(1)')).toBe(false)
  expect(isSafeUrl('not a url')).toBe(false)
})

test('accepts valid content unchanged', () => {
  expect(parseContent(fixture)).toEqual(fixture)
})

test('rejects bad content, naming the problem', () => {
  expect(() => parseContent(null)).toThrow()
  expect(() => parseContent(withPages([]))).toThrow(/pages/)
  expect(() => parseContent(withPages([home, home]))).toThrow(/slug/)
  expect(() => parseContent(withPages([{ ...home, slug: 'My Page' }]))).toThrow(/slug/)
  expect(() => parseContent(withPages([{ ...home, blocks: [{ type: 'video' }] }]))).toThrow(/type/)
  expect(() => parseContent(withPages([{ ...home, blocks: [{ type: 'list', items: 'no' }] }]))).toThrow(/items/)
  expect(() => parseContent(withPages([{ ...home, blocks: [{ type: 'links', links: [{ label: 'x', url: 'javascript:alert(1)' }] }] }]))).toThrow(/url/)
  expect(() => parseContent({ ...fixture, theme: { ...theme, bg: 5 } })).toThrow(/theme\.bg/)
})

test('the content being published is valid', () => {
  const live = JSON.parse(readFileSync('content/content.json', 'utf8'))
  expect(() => parseContent(live)).not.toThrow()
})

test('rejects colours that are not hex', () => {
  expect(() => parseContent({ ...fixture, theme: { ...theme, bg: 'red' } })).toThrow(/theme\.bg/)
})

test('a half-finished draft is restorable, a damaged one is not', () => {
  const half = withPages([{ ...home, slug: '', blocks: [{ type: 'links', links: [{ label: '', url: 'https://' }] }] }])
  expect(readDraft(JSON.stringify({ content: half, sha: 'a', dirty: true }))?.sha).toBe('a')
  expect(readDraft('{oops')).toBeNull()
  expect(readDraft(JSON.stringify({ content: { name: 'x' }, sha: 'a' }))).toBeNull()
  expect(readDraft(JSON.stringify({ content: half }))).toBeNull()
  expect(readDraft(null)).toBeNull()
})

test('the admin address is reserved and glow colours are checked', () => {
  expect(() => parseContent(withPages([{ ...home, slug: 'admin-controls' }]))).toThrow(/reserved/)
  expect(() => parseContent(withPages([{ ...home, slug: 'admin' }]))).not.toThrow()
  expect(() => parseContent({ ...fixture, theme: { ...theme, glow: ['#000000', 'blue', '#ffffff'] } })).toThrow(/glow/)
})

test('gallery images must be files in uploads', () => {
  const gallery = (src: string) => withPages([{ ...home, blocks: [{ type: 'gallery', images: [{ src, alt: '' }] }] }])
  expect(() => parseContent(gallery('uploads/1-a_b.jpg'))).not.toThrow()
  for (const src of ['https://evil.example/x.png', '/evil.example/x.png', 'uploads/../x.png']) {
    expect(() => parseContent(gallery(src))).toThrow(/src/)
  }
})
