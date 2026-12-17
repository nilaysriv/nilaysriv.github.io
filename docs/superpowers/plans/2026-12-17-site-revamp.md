# Site Revamp Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A React, terminal-style, phone-friendly portfolio with an admin area that publishes through GitHub.

**Architecture:** A static Vite app renders `content.json`. Code lives on `main`; content and images live on an orphan `content` branch. The admin area writes to that branch with the GitHub API and dispatches a Pages build.

**Tech Stack:** Vite, React, TypeScript, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-17-site-revamp-design.md`

## Global Constraints

- No runtime dependencies beyond `react` and `react-dom`. Hash routing, no router library.
- One column below 700px. Tap targets at least 44px. No hover-only actions. The prompt is never auto-focused.
- Everything a command does is also reachable by tap.
- The phone number appears nowhere in the repo.
- Links are limited to `http`, `https`, `mailto`. No `dangerouslySetInnerHTML`.
- Work on branch `revamp`. No push, merge or remote branch creation without the owner's yes.

## Review Focus

- `content.json` missing or malformed: the site shows a readable error, not a blank page (Task 3).
- Publishing twice in a row: the second save uses the new sha and does not report a false conflict (Task 4).
- Save succeeds but the build dispatch fails: the admin says "saved, not deployed" and offers retry (Tasks 4, 5).
- URL points to a renamed or deleted page: home is shown; the last page cannot be deleted (Tasks 1, 3).
- Uploads with duplicate names, spaces, or non-image files: unique safe name, or a clear rejection (Task 4).

---

### Task 1: Scaffold and content model

**Files:**
- Create: `package.json`, `tsconfig.json`, `vite.config.ts`, `.gitignore`, `src/content.ts`, `src/content.test.ts`, `content/content.json`

**Interfaces — Produces:**
```ts
type Block =
  | { type: 'text'; title?: string; body: string }
  | { type: 'list'; title?: string; items: string[] }
  | { type: 'tags'; title?: string; groups: { label: string; tags: string[] }[] }
  | { type: 'timeline'; title?: string; entries: { role: string; org: string; period: string; bullets: string[] }[] }
  | { type: 'links'; title?: string; links: { label: string; url: string }[] }
  | { type: 'gallery'; title?: string; images: { src: string; alt: string }[] }
interface Page { slug: string; title: string; columns: 1 | 2; blocks: Block[] }
interface Theme { bg: string; panel: string; text: string; accent: string; muted: string }
interface Content { name: string; theme: Theme; pages: Page[] }
function parseContent(json: unknown): Content   // throws Error naming the bad path
function isSafeUrl(url: string): boolean
```

- [ ] Scaffold: `vite.config.ts` sets `publicDir: 'content'`, `base: '/'`. Scripts `dev`, `build` (`tsc --noEmit && vite build`), `test` (`vitest run`). `.gitignore`: `node_modules`, `dist`. `content/` is committed on `revamp` until Task 6 moves it.
- [ ] Write failing tests:
```ts
expect(isSafeUrl('https://github.com/nilaysriv')).toBe(true)
expect(isSafeUrl('mailto:a@b.co')).toBe(true)
expect(isSafeUrl('javascript:alert(1)')).toBe(false)
expect(() => parseContent({ name: 'x', theme, pages: [] })).toThrow(/pages/)
expect(() => parseContent(withPages([home, home]))).toThrow(/slug/)      // duplicate
expect(() => parseContent(withPages([{ ...home, slug: 'My Page' }]))).toThrow(/slug/)  // must match /^[a-z0-9-]+$/
expect(() => parseContent(withLink('javascript:alert(1)'))).toThrow(/url/)
expect(parseContent(seed).pages.map(p => p.slug)).toEqual(['home','skills','experience','projects','education','artworks'])
// plus: the seed contains no phone number
```
- [ ] Run `npm test`; expect FAIL.
- [ ] Implement, and write `content.json` from `C:\Users\Niley\Downloads\Nilay Rakesh Resume.docx`: home (summary text; links: email, LinkedIn, GitHub, plus Instagram and Spotify from `index.html`), skills (tags), experience (timeline, all four roles and the award), projects (the two, with links), education, artworks (21 images as `uploads/artN.jpg`). Copy `images/art*.jpg` to `content/uploads/` and `images/fox.png` to `content/`.
- [ ] Run `npm test`; expect PASS. Commit.

### Task 2: Terminal commands

**Files:** Create `src/terminal.ts`, `src/terminal.test.ts`, `src/themes.ts`

**Interfaces — Consumes:** `Content`, `Theme`. **Produces:**
```ts
const THEMES: Record<'amoled' | 'dracula' | 'matrix' | 'light', Theme>
type Action =
  | { kind: 'print'; lines: string[] } | { kind: 'go'; slug: string }
  | { kind: 'theme'; name: keyof typeof THEMES } | { kind: 'open'; url: string } | { kind: 'clear' }
function run(input: string, content: Content): Action
```

- [ ] Write failing tests:
```ts
expect(run('ls', c)).toEqual({ kind: 'print', lines: ['home','skills','experience','projects','education','artworks'] })
expect(run('  CD Skills ', c)).toEqual({ kind: 'go', slug: 'skills' })
expect(run('cd nope', c)).toEqual({ kind: 'print', lines: ['cd: no such page: nope'] })
expect((run('cat experience', c) as any).lines.join('\n')).toContain('Hinduja Renewables')
expect(run('theme matrix', c)).toEqual({ kind: 'theme', name: 'matrix' })
expect(run('open github', c)).toEqual({ kind: 'open', url: 'https://github.com/nilaysriv' })
expect(run('rm -rf /', c)).toEqual({ kind: 'print', lines: ['command not found: rm (try help)'] })
expect(run('', c)).toEqual({ kind: 'print', lines: [] })
expect(run('clear', c)).toEqual({ kind: 'clear' })
```
- [ ] Run `npm test`; expect FAIL. Implement `help`, `ls`, `cd`, `cat`, `theme`, `open`, `clear`. Run; expect PASS. Commit.

### Task 3: Public site

**Files:** Create `index.html` (replaces the old one), `src/main.tsx`, `src/App.tsx`, `src/PageView.tsx`, `src/Terminal.tsx`, `src/styles.css`, `src/route.ts`, `src/route.test.ts`. Delete `script.js`, `styles.css`.

**Interfaces — Consumes:** Tasks 1, 2. **Produces:**
```ts
function pageFor(hash: string, content: Content): Page            // unknown or empty -> pages[0]
function PageView(props: { page: Page; assetBase: string }): JSX.Element
```

- [ ] Write failing tests: `pageFor('#/skills', c).slug === 'skills'`, `pageFor('#/gone', c).slug === 'home'`, `pageFor('', c).slug === 'home'`. Run; expect FAIL; implement; expect PASS.
- [ ] Build the UI: fetch `content.json`, run it through `parseContent`, show `error: <message>` on failure. Theme colors become CSS variables; a visitor's `theme` choice persists in `localStorage`. Tabs per page, window-style panels, monospace font. Prompt at the bottom with tappable chips `help`, `ls`, `theme matrix`, `clear`. Gallery images use `loading="lazy"`. `#/admin` renders a placeholder until Task 5.
- [ ] Verify with `npm run dev` at 1280px and 375px: every tab loads, commands work, no horizontal scroll. Temporarily break `content.json` and see the error. `npm run build` passes. Commit.

### Task 4: GitHub client

**Files:** Create `src/github.ts`, `src/github.test.ts`

**Interfaces — Consumes:** `parseContent`. **Produces:**
```ts
const REPO = 'nilaysriv/nilaysriv.github.io'
class ConflictError extends Error {}
function uploadName(original: string, now: number): string   // 'My Art (1).PNG', 5 -> '5-my-art-1.jpg'
function createClient(token: string, fetchFn?: typeof fetch): {
  load(): Promise<{ content: Content; sha: string }>
  save(content: Content, sha: string): Promise<string>       // new sha
  upload(name: string, base64: string): Promise<string>      // 'uploads/<name>'
  deploy(): Promise<void>                                    // dispatch deploy.yml on main
  latestRun(): Promise<{ status: string; conclusion: string | null; url: string } | null>
}
```

- [ ] Write failing tests with a fake `fetchFn`:
  - `uploadName('My Art (1).PNG', 5) === '5-my-art-1.jpg'`; two different `now` values give different names.
  - `load` requests `?ref=content` with `cache: 'no-store'` and round-trips non-ASCII text (`'— Delhi ✓'`).
  - `save` sends `branch: 'content'` and the sha, and returns the response's new sha.
  - `save` with invalid content throws and makes no request.
  - `save` on 409 or 422 rejects with `ConflictError`.
  - 401 rejects with `/token is invalid or expired/`; 403 and 404 with `/token lacks access/`.
  - `deploy` on a non-2xx response rejects.
- [ ] Run; expect FAIL. Implement with the Contents and Actions REST APIs; encode with `TextEncoder`, not bare `btoa`. Run; expect PASS. Commit.

### Task 5: Admin area

**Files:** Create `src/admin/Admin.tsx`, `src/admin/BlockEditor.tsx`, `src/admin/image.ts`, `src/admin/edit.ts`, `src/admin/edit.test.ts`; modify `src/App.tsx`.

**Interfaces — Consumes:** Tasks 1-4. **Produces:**
```ts
function move<T>(list: T[], index: number, delta: -1 | 1): T[]     // no-op past either end
function removePage(content: Content, slug: string): Content       // no-op if only one page
function resizeToJpeg(file: File, max?: number): Promise<string>   // base64; max 1600; rejects non-images
```

- [ ] Write failing tests for `move` (both ends unchanged, middle swaps, input not mutated) and `removePage` (last page stays). Run; expect FAIL; implement; expect PASS.
- [ ] Build: token login and logout (`localStorage`); add, remove, rename, reorder pages; column choice; add, remove, reorder blocks with a form per block type; theme preset and five color inputs; multi-file upload through `resizeToJpeg`; preview using `PageView` with `assetBase` set to `https://raw.githubusercontent.com/${REPO}/content/`; publish = `save` then `deploy`, then poll `latestRun` into a log panel.
- [ ] Errors keep the draft. A deploy failure after a good save shows "saved, not deployed" with a retry button. A rejected file shows its name.
- [ ] Verify at 1280px and 375px with a fake token (error message appears) and with a stubbed client (edit, reorder, preview). Real publishing is checked in Task 6. Commit.

### Task 6: Deploy and cutover

**Files:** Create `.github/workflows/deploy.yml`; modify `README.md`, `.gitignore`; delete `images/`, `fox.png`.

- [ ] Workflow: triggers `push` on `main` and `workflow_dispatch`; checkout `main`; checkout `content` into `content/`; `npm ci`, `npm test`, `npm run build`; `upload-pages-artifact` and `deploy-pages`; permissions `contents: read`, `pages: write`, `id-token: write`; concurrency group `pages`.
- [ ] README: local dev (`git worktree add content content`), token setup (this repo only; Contents and Actions read/write; set an expiry), Pages setting.
- [ ] **Ask the owner before this step.** Create orphan branch `content` from `content/` (plus the other old images under `uploads/`) and push it. Then untrack `content/`, `images/`, `fox.png` on `revamp` and ignore `content/`.
- [ ] Verify a clean build from `revamp` plus the `content` worktree. Commit.
- [ ] **Ask the owner.** Owner sets Pages source to GitHub Actions; merge `revamp` to `main` and push. Confirm the live site on a desktop and a phone.
- [ ] Owner logs in with their token, uploads one image, publishes, and sees it live.
