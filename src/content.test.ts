import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { isSafeUrl, parseContent } from './content'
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
