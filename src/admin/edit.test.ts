import { expect, test } from 'vitest'
import { fixture } from '../fixture'
import { move, removePage, tidy, unused } from './edit'

const NOW = 1_800_000_000_000

test('move swaps neighbours, ignores the ends and never mutates', () => {
  const list = ['a', 'b', 'c']
  expect(move(list, 1, -1)).toEqual(['b', 'a', 'c'])
  expect(move(list, 1, 1)).toEqual(['a', 'c', 'b'])
  expect(move(list, 0, -1)).toEqual(list)
  expect(move(list, 2, 1)).toEqual(list)
  expect(list).toEqual(['a', 'b', 'c'])
})

test('removePage removes by slug but keeps the last page', () => {
  expect(removePage(fixture, 'skills').pages.map((p) => p.slug)).toEqual(['home', 'experience'])
  const one = { ...fixture, pages: [fixture.pages[0]] }
  expect(removePage(one, 'home')).toEqual(one)
})

test('tidy drops blank lines left by the editor', () => {
  const messy = {
    ...fixture,
    pages: [{ ...fixture.pages[0], blocks: [
      { type: 'list' as const, items: ['a', '', '  '] },
      { type: 'tags' as const, groups: [{ label: 'x', tags: ['React', ''] }] },
      { type: 'timeline' as const, entries: [{ role: 'r', org: 'o', period: 'p', bullets: ['', 'b'] }] },
    ] }],
  }
  expect(tidy(messy).pages[0].blocks).toEqual([
    { type: 'list', items: ['a'] },
    { type: 'tags', groups: [{ label: 'x', tags: ['React'] }] },
    { type: 'timeline', entries: [{ role: 'r', org: 'o', period: 'p', bullets: ['b'] }] },
  ])
})

test('unused finds uploads no page refers to', () => {
  const content = { ...fixture, pages: [{ ...fixture.pages[0], blocks: [{ type: 'gallery' as const, images: [{ src: 'uploads/a.jpg', alt: '' }] }] }] }
  const files = [{ path: 'uploads/a.jpg', sha: '1' }, { path: 'uploads/b.jpg', sha: '2' }]
  expect(unused(files, content, NOW)).toEqual([files[1]])
})

test('unused keeps files that a link or text points to', () => {
  const content = { ...fixture, pages: [{ ...fixture.pages[0], blocks: [{ type: 'links' as const, links: [{ label: 'CV', url: 'https://x.github.io/uploads/cv.pdf' }] }] }] }
  expect(unused([{ path: 'uploads/cv.pdf', sha: '1' }], content, NOW)).toEqual([])
})

test('unused spares recent uploads, which another device may not have published yet', () => {
  const day = 86_400_000
  const files = [{ path: `uploads/${NOW - day}-new.jpg` }, { path: `uploads/${NOW - 31 * day}-old.jpg` }]
  expect(unused(files, fixture, NOW)).toEqual([files[1]])
})
