import type { Block, Content } from '../content'

export function move<T>(list: T[], index: number, delta: -1 | 1): T[] {
  const to = index + delta
  if (to < 0 || to >= list.length) return list
  const next = [...list]
  ;[next[index], next[to]] = [next[to], next[index]]
  return next
}

export function removePage(content: Content, slug: string): Content {
  if (content.pages.length === 1) return content
  return { ...content, pages: content.pages.filter((p) => p.slug !== slug) }
}

const filled = (lines: string[]) => lines.filter((l) => l.trim())

function tidyBlock(b: Block): Block {
  if (b.type === 'list') return { ...b, items: filled(b.items) }
  if (b.type === 'tags') return { ...b, groups: b.groups.map((g) => ({ ...g, tags: filled(g.tags) })) }
  if (b.type === 'timeline') return { ...b, entries: b.entries.map((e) => ({ ...e, bullets: filled(e.bullets) })) }
  return b
}

// The line-per-item textareas keep blank lines while typing; strip them before publishing.
export function tidy(content: Content): Content {
  return { ...content, pages: content.pages.map((p) => ({ ...p, blocks: p.blocks.map(tidyBlock) })) }
}

// A file counts as used if any part of the published content mentions its path.
export function unused<T extends { path: string }>(files: T[], content: Content): T[] {
  const text = JSON.stringify(content)
  return files.filter((f) => !text.includes(f.path))
}
