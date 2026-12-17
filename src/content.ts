export type Block =
  | { type: 'text'; title?: string; body: string }
  | { type: 'list'; title?: string; items: string[] }
  | { type: 'tags'; title?: string; groups: { label: string; tags: string[] }[] }
  | { type: 'timeline'; title?: string; entries: { role: string; org: string; period: string; bullets: string[] }[] }
  | { type: 'links'; title?: string; links: { label: string; url: string }[] }
  | { type: 'gallery'; title?: string; images: { src: string; alt: string }[] }
export interface Page { slug: string; title: string; columns: 1 | 2; blocks: Block[] }
export interface Theme { bg: string; panel: string; text: string; accent: string; muted: string; glow?: string[] }
export interface Content { name: string; theme: Theme; pages: Page[] }

export function isSafeUrl(url: string): boolean {
  try {
    return ['http:', 'https:', 'mailto:'].includes(new URL(url).protocol)
  } catch {
    return false
  }
}

type Check = (value: unknown, path: string) => void

const fail = (path: string, want: string): never => {
  throw new Error(`${path}: ${want}`)
}
// Set while reading a saved draft, which may hold half-typed addresses and links.
let lenient = false
const str: Check = (v, p) => { if (typeof v !== 'string') fail(p, 'expected text') }
const url: Check = (v, p) => { if (typeof v !== 'string' || !(lenient || isSafeUrl(v))) fail(p, 'url must be http, https or mailto') }
const list = (item: Check): Check => (v, p) => {
  if (!Array.isArray(v)) fail(p, 'expected a list')
  ;(v as unknown[]).forEach((x, i) => item(x, `${p}[${i}]`))
}
const shape = (fields: Record<string, Check>): Check => (v, p) => {
  if (typeof v !== 'object' || v === null) fail(p, 'expected an object')
  for (const [key, check] of Object.entries(fields)) check((v as Record<string, unknown>)[key], `${p}.${key}`)
}

const blocks: Record<Block['type'], Check> = {
  text: shape({ body: str }),
  list: shape({ items: list(str) }),
  tags: shape({ groups: list(shape({ label: str, tags: list(str) })) }),
  timeline: shape({ entries: list(shape({ role: str, org: str, period: str, bullets: list(str) })) }),
  links: shape({ links: list(shape({ label: str, url })) }),
  gallery: shape({ images: list(shape({ src: (v, p) => upload(v, p), alt: str })) }),
}

const block: Check = (v, p) => {
  const b = v as { type?: string; title?: unknown } | null
  if (!b?.type || !Object.hasOwn(blocks, b.type)) fail(`${p}.type`, 'unknown block type')
  if (b!.title !== undefined) str(b!.title, `${p}.title`)
  blocks[b!.type as Block['type']](v, p)
}

const upload: Check = (v, p) => { if (typeof v !== 'string' || !/^uploads\/[\w.-]+$/.test(v)) fail(p, 'src must be a file in uploads/') }
const colour: Check = (v, p) => { if (typeof v !== 'string' || !/^#[0-9a-f]{6}$/i.test(v)) fail(p, 'expected a colour like #1a2b3c') }

const glow: Check = (v, p) => {
  if (v === undefined) return
  if (!Array.isArray(v) || v.length !== 3) fail(p, 'expected 3 colours')
  list(colour)(v, p)
}

const page = shape({
  slug: (v, p) => {
    if (typeof v !== 'string' || !(lenient || /^[a-z0-9-]+$/.test(v))) fail(p, 'slug must use a-z, 0-9 and -')
    if (v === 'admin-controls' && !lenient) fail(p, 'slug "admin-controls" is reserved for the admin area')
  },
  title: str,
  columns: (v, p) => { if (v !== 1 && v !== 2) fail(p, 'columns must be 1 or 2') },
  blocks: list(block),
})

export function parseContent(json: unknown): Content {
  shape({
    name: str,
    theme: shape({ bg: colour, panel: colour, text: colour, accent: colour, muted: colour, glow }),
    pages: list(page),
  })(json, 'content')
  const content = json as Content
  if (content.pages.length === 0) fail('content.pages', 'need at least one page')
  const slugs = content.pages.map((p) => p.slug)
  if (!lenient && new Set(slugs).size !== slugs.length) fail('content.pages', 'duplicate slug')
  return content
}

export function readDraft(saved: string | null): { content: Content; sha: string; dirty: boolean } | null {
  lenient = true
  try {
    const draft = JSON.parse(saved ?? 'null')
    if (typeof draft?.sha !== 'string') return null
    return { content: parseContent(draft.content), sha: draft.sha, dirty: true }
  } catch {
    return null
  } finally {
    lenient = false
  }
}
