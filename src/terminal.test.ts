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
  expect(run('theme constructor', c)).toEqual(print('theme: unknown (run themes for the list)'))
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

test('open asks which one when labels repeat', () => {
  const links = [{ label: 'Repo', url: 'https://a.co' }, { label: 'Repo', url: 'https://b.co' }]
  const two = { ...c, pages: [{ ...c.pages[0], blocks: [{ type: 'links' as const, links }] }] }
  expect(run('open repo', two)).toEqual(print('open: several links named repo:', '  open repo 1  https://a.co', '  open repo 2  https://b.co'))
  expect(run('open repo 2', two)).toEqual({ kind: 'open', url: 'https://b.co' })
  expect(run('open repo 3', two)).toEqual(print('open: no such link: repo 3'))
})

test('every terminal scheme is selectable, by variant or family name', () => {
  expect(run('theme tokyo-night-storm', c)).toEqual({ kind: 'theme', name: 'tokyo-night-storm' })
  expect(run('theme dracula', c)).toEqual({ kind: 'theme', name: 'dracula-default' })
  expect(run('theme gruvbox', c)).toEqual({ kind: 'theme', name: 'gruvbox-dark' })
  const listed = run('themes', c)
  expect(listed.kind === 'print' && listed.lines.join(' ')).toContain('catppuccin')
  expect(Object.keys(THEMES).length).toBeGreaterThanOrEqual(80)
  for (const theme of Object.values(THEMES))
    for (const colour of [theme.bg, theme.panel, theme.text, theme.accent, theme.muted]) expect(colour).toMatch(/^#[0-9a-f]{6}$/)
})

test('admin-controls opens the admin login and is not advertised', () => {
  expect(run('admin-controls', c)).toEqual({ kind: 'go', slug: 'admin-controls' })
  const help = run('help', c)
  expect(help.kind === 'print' && help.lines.join(' ')).not.toContain('admin')
})

test('each scheme glows in its own colours', () => {
  for (const theme of Object.values(THEMES)) expect(theme.glow).toHaveLength(3)
  expect(THEMES['dracula-default'].glow).not.toEqual(THEMES['gruvbox-dark'].glow)
})
