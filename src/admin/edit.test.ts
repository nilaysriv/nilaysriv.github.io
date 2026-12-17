import { expect, test } from 'vitest'
import { fixture } from '../fixture'
import { move, removePage, tidy } from './edit'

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
