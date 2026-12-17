import { expect, test } from 'vitest'
import { fixture as c } from './fixture'
import { pageFor } from './route'

test('picks the page from the hash, falling back to the first', () => {
  expect(pageFor('#/skills', c).slug).toBe('skills')
  expect(pageFor('#/gone', c).slug).toBe('home')
  expect(pageFor('', c).slug).toBe('home')
})
