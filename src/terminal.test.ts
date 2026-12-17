import { expect, test } from 'vitest'
import { fixture as c } from './fixture'
import { run } from './terminal'
import { THEMES } from './themes'

const print = (...lines: string[]) => ({ kind: 'print', lines })

test('ls lists pages', () => expect(run('ls', c)).toEqual(print('home', 'skills', 'experience')))
test('cd goes to a page, ignoring case and spaces', () => {
  expect(run('  CD Skills ', c)).toEqual({ kind: 'go', slug: 'skills' })
  expect(run('cd nope', c)).toEqual(print('cd: no such page: nope'))
})
test('cat prints a page as text', () => {
  const out = run('cat experience', c)
  expect(out.kind === 'print' && out.lines.join('\n')).toContain('Hinduja Renewables')
  expect(run('cat', c)).toEqual(print('cat: no such page: '))
})
test('theme switches presets', () => {
  expect(run('theme matrix', c)).toEqual({ kind: 'theme', name: 'matrix' })
  expect(run('theme constructor', c)).toEqual(print(`theme: try ${Object.keys(THEMES).join(', ')}`))
})
test('open finds a link by label', () => {
  expect(run('open github', c)).toEqual({ kind: 'open', url: 'https://github.com/nilaysriv' })
  expect(run('open nope', c)).toEqual(print('open: no such link: nope'))
})
test('help, clear, empty and unknown', () => {
  expect(run('help', c).kind).toBe('print')
  expect(run('clear', c)).toEqual({ kind: 'clear' })
  expect(run('', c)).toEqual(print())
  expect(run('rm -rf /', c)).toEqual(print('command not found: rm (try help)'))
})

test('theme default returns to the owner colours', () => {
  expect(run('theme default', c)).toEqual({ kind: 'theme', name: 'default' })
})
