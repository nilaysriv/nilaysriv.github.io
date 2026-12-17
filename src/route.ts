import type { Content, Page } from './content'

export function pageFor(hash: string, content: Content): Page {
  return content.pages.find((p) => `#/${p.slug}` === hash) ?? content.pages[0]
}
