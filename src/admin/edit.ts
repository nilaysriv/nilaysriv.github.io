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

const GRACE_MS = 30 * 86_400_000

// A file counts as used if the published content mentions its path. Recent uploads are
// spared too: a draft on another device may use them without having published yet.
export function unused<T extends { path: string }>(files: T[], content: Content, now: number): T[] {
  const text = JSON.stringify(content)
  return files.filter((f) => {
    const uploaded = Number(/^uploads\/(\d{13})-/.exec(f.path)?.[1] ?? 0)
    return now - uploaded > GRACE_MS && !text.includes(f.path)
  })
}
