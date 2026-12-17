import type { Block, Content } from './content'
import { THEMES } from './themes'

export type Action =
  | { kind: 'print'; lines: string[] }
  | { kind: 'go'; slug: string }
  | { kind: 'theme'; name: keyof typeof THEMES | 'default' }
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
        `theme <name>  default | ${Object.keys(THEMES).join(' | ')}`, 'open <link>   open a link', 'clear         clear output')
    case 'ls': return print(...content.pages.map((p) => p.slug))
    case 'cd': return page ? { kind: 'go', slug: page.slug } : print(`cd: no such page: ${arg}`)
    case 'cat': return page ? print(...page.blocks.flatMap(textOf)) : print(`cat: no such page: ${arg}`)
    case 'theme':
      return arg === 'default' || arg === 'default' || Object.hasOwn(THEMES, arg)
        ? { kind: 'theme', name: arg as keyof typeof THEMES | 'default' }
        : print(`theme: try ${Object.keys(THEMES).join(', ')}`)
    case 'open': {
      const links = content.pages.flatMap((p) => p.blocks.flatMap((b) => (b.type === 'links' ? b.links : [])))
      const hit = links.find((l) => l.label.toLowerCase() === arg)
      return hit ? { kind: 'open', url: hit.url } : print(`open: no such link: ${arg}`)
    }
    case 'clear': return { kind: 'clear' }
    default: return print(`command not found: ${cmd} (try help)`)
  }
}
