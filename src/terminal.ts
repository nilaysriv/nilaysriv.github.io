import type { Block, Content } from './content'
import { resolveTheme, THEME_GROUPS } from './themes'

export type Action =
  | { kind: 'print'; lines: string[] }
  | { kind: 'go'; slug: string }
  | { kind: 'theme'; name: string }
  | { kind: 'open'; url: string }
  | { kind: 'clear' }

const print = (...lines: string[]): Action => ({ kind: 'print', lines })

function textOf(b: Block): string[] {
  const title = b.title ? [`# ${b.title}`] : []
  switch (b.type) {
    case 'text': return [...title, b.body]
    case 'list': return [...title, ...b.items.map((i) => `- ${i}`)]
    case 'tags': return [...title, ...b.groups.map((g) => `${g.label}: ${g.tags.join(', ')}`)]
    case 'timeline':
      return [...title, ...b.entries.flatMap((e) => [`${e.role} @ ${e.org} (${e.period})`, ...e.bullets.map((x) => `  - ${x}`)])]
    case 'links': return [...title, ...b.links.map((l) => `${l.label}: ${l.url}`)]
    case 'gallery': return [...title, `${b.images.length} images (cd to view)`]
  }
}

export function run(input: string, content: Content): Action {
  const [cmd = '', ...rest] = input.trim().split(/\s+/)
  const arg = rest.join(' ').toLowerCase()
  const page = content.pages.find((p) => p.slug === arg)
  switch (cmd.toLowerCase()) {
    case '': return print()
    case 'help':
      return print('ls            list pages', 'cd <page>     go to a page', 'cat <page>    print a page',
        'theme <name>  change colors (themes lists them)', 'themes        list color schemes', 'open <link>   open a link', 'clear         clear output')
    case 'ls': return print(...content.pages.map((p) => p.slug))
    case 'cd': return page ? { kind: 'go', slug: page.slug } : print(`cd: no such page: ${arg}`)
    case 'cat': return page ? print(...page.blocks.flatMap(textOf)) : print(`cat: no such page: ${arg}`)
    case 'themes':
      return print(...Object.entries(THEME_GROUPS).map(([family, names]) => `${family}: ${names.join(' ')}`))
    case 'theme': {
      const name = arg === 'default' ? arg : resolveTheme(arg)
      return name ? { kind: 'theme', name } : print('theme: unknown (run themes for the list)')
    }
    case 'open': {
      const links = content.pages.flatMap((p) => p.blocks.flatMap((b) => (b.type === 'links' ? b.links : [])))
      const named = (label: string) => links.filter((l) => l.label.toLowerCase() === label)
      const exact = named(arg)
      if (exact.length > 1) {
        return print(`open: several links named ${arg}:`, ...exact.map((l, i) => `  open ${arg} ${i + 1}  ${l.url}`))
      }
      const [, label, n] = arg.match(/^(.*) (\d+)$/) ?? []
      const hit = exact[0] ?? (label ? named(label)[Number(n) - 1] : undefined)
      return hit ? { kind: 'open', url: hit.url } : print(`open: no such link: ${arg}`)
    }
    case 'clear': return { kind: 'clear' }
    case 'admin-controls': return { kind: 'go', slug: 'admin-controls' }
    default: return print(`command not found: ${cmd} (try help)`)
  }
}
