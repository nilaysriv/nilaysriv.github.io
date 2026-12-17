import { useEffect, useState, type FormEvent } from 'react'
import { readDraft, type Block, type Content, type Page } from '../content'
import { BRANCH, createClient, REPO, uploadName, type Client } from '../github'
import { PageView } from '../PageView'
import { applyTheme } from '../theme'
import { ThemeOptions } from '../ThemeOptions'
import { THEMES } from '../themes'
import { BlockEditor, emptyBlock, Field, RowButtons } from './BlockEditor'
import { watchDeploy } from './deploy'
import { move, removePage, tidy, unused } from './edit'
import { prepareImage } from './image'

const ASSETS = `https://raw.githubusercontent.com/${REPO}/${BRANCH}/`
const TOKEN = 'gh-token'
const DRAFT = 'draft'
const BLOCK_TYPES: Block['type'][] = ['text', 'list', 'tags', 'timeline', 'links', 'gallery']

interface Draft { content: Content; sha: string; dirty: boolean }

const message = (e: unknown) => (e instanceof Error ? e.message : String(e))

export function Admin() {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN) ?? '')
  const [client, setClient] = useState<Client>()
  const [draft, setDraft] = useState<Draft>()
  const [index, setIndex] = useState(0)
  const [preview, setPreview] = useState(false)
  const [busy, setBusy] = useState(false)
  const [log, setLog] = useState<string[]>([])
  const [retry, setRetry] = useState(false)

  const say = (line: string) => setLog((old) => [...old, line])

  // Unpublished edits survive reloads, navigation and expired tokens.
  useEffect(() => {
    if (!draft) return
    applyTheme(draft.content.theme)
    if (draft.dirty) localStorage.setItem(DRAFT, JSON.stringify(draft))
    else localStorage.removeItem(DRAFT)
  }, [draft])

  const run = async (task: () => Promise<void>) => {
    setBusy(true)
    try {
      await task()
    } catch (e) {
      say(`error: ${message(e)}`)
    } finally {
      setBusy(false)
    }
  }

  const login = (value: string) => run(async () => {
    const next = createClient(value)
    const loaded = await next.load()
    const stored = localStorage.getItem(DRAFT)
    const saved = readDraft(stored)
    localStorage.setItem(TOKEN, value)
    setClient(next)
    setDraft(saved ?? { ...loaded, dirty: false })
    say(saved ? 'restored unpublished draft' : stored ? 'saved draft was damaged and has been dropped' : 'content loaded')
  })

  useEffect(() => {
    if (token) void login(token)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const logout = () => {
    localStorage.removeItem(TOKEN)
    setToken('')
    setClient(undefined)
    setDraft(undefined)
    setRetry(false)
    setLog([])
  }

  if (!client || !draft) {
    const submit = (e: FormEvent) => {
      e.preventDefault()
      void login(token.trim())
    }
    return (
      <main>
        <h1>admin</h1>
        <form className="panel login" onSubmit={submit}>
          <div className="panel-title">ssh admin@portfolio</div>
          <label className="field">GitHub token
            <input type="password" value={token} onChange={(e) => setToken(e.target.value)} autoComplete="off" />
          </label>
          <p className="muted">Fine-grained token for {REPO} with Contents and Actions read/write. Stored in this browser until you log out.</p>
          <button disabled={busy || !token.trim()}>{busy ? 'connecting…' : 'login'}</button>
          {log.length > 0 && <pre>{log.join('\n')}</pre>}
        </form>
      </main>
    )
  }

  const { content } = draft
  const at = Math.min(index, content.pages.length - 1)
  const page = content.pages[at]
  const duplicate = content.pages.filter((p) => p.slug === page.slug).length > 1
  const edit = (change: (c: Content) => Content) => setDraft((d) => d && { ...d, content: change(d.content), dirty: true })
  const editPage = (change: (p: Page) => Page) => edit((c) => ({ ...c, pages: c.pages.map((p, i) => (i === at ? change(p) : p)) }))
  const setBlocks = (blocks: Block[]) => editPage((p) => ({ ...p, blocks }))

  const addPage = () => {
    let n = content.pages.length + 1
    while (content.pages.some((p) => p.slug === `page-${n}`)) n++
    edit((c) => ({ ...c, pages: [...c.pages, { slug: `page-${n}`, title: `Page ${n}`, columns: 1, blocks: [] }] }))
    setIndex(content.pages.length)
  }

  const upload = (blockIndex: number, files: File[]) => run(async () => {
    for (const [i, file] of files.entries()) {
      try {
        const { data, ext } = await prepareImage(file)
        const src = await client.upload(uploadName(file.name, Date.now() + i, ext), data)
        editPage((p) => ({
          ...p,
          blocks: p.blocks.map((b, j) =>
            j === blockIndex && b.type === 'gallery' ? { ...b, images: [...b.images, { src, alt: file.name.replace(/\.[^.]*$/, '') }] } : b),
        }))
        say(`uploaded ${file.name}`)
      } catch (e) {
        say(`error: ${file.name}: ${message(e)}`)
      }
    }
  })

  // Resolves once the build is dispatched; watching it must not keep the editor locked.
  const deploy = async () => {
    setRetry(true)
    const before = await client.latestRun()
    await client.deploy()
    setRetry(false)
    say('build started')
    void watchDeploy(client, before?.url, say)
  }

  const publish = () => run(async () => {
    const next = tidy(content)
    const sha = await client.save(next, draft.sha)
    setDraft({ content: next, sha, dirty: false })
    say('saved')
    try {
      await deploy()
    } catch (e) {
      say(`saved, not deployed: ${message(e)}`)
    }
  })

  const findUnused = async () => {
    const live = await client.load()
    return unused(await client.listUploads(), live.content, Date.now())
  }

  const cleanup = () => run(async () => {
    const found = await findUnused()
    if (!found.length) return say('no unused uploads older than 30 days')
    if (!confirm(`Delete ${found.length} uploads that no published page uses?`)) return
    // Checked again: another device may have published while the question was open.
    const dead = await findUnused()
    for (const file of dead) await client.remove(file.path, file.sha)
    say(`deleted ${dead.length} unused uploads`)
  })

  const discard = () => run(async () => {
    if (draft.dirty && !confirm('Discard unpublished changes?')) return
    setDraft({ ...(await client.load()), dirty: false })
    say('reloaded from GitHub')
  })

  return (
    <>
      <header className="bar">
        <span className="prompt-label">admin@portfolio:~#{draft.dirty ? ' (unpublished)' : ''}</span>
        <div className="actions">
          <button onClick={() => setPreview(!preview)}>{preview ? 'edit' : 'preview'}</button>
          <button onClick={publish} disabled={busy || !draft.dirty}>publish</button>
          {retry && !busy && <button onClick={() => run(deploy)}>retry deploy</button>}
          <button onClick={discard} disabled={busy}>reload</button>
          <button onClick={cleanup} disabled={busy || draft.dirty} title="Publish first">clean uploads</button>
          <button onClick={logout} disabled={busy}>logout</button>
          <a className="button" href="#/">site</a>
        </div>
      </header>
      <main>
        {log.length > 0 && <pre className="panel log-panel" aria-live="polite">{log.slice(-8).join('\n')}</pre>}
        <label className="field">Editing page
          <select value={at} onChange={(e) => setIndex(Number(e.target.value))}>
            {content.pages.map((p, i) => <option key={i} value={i}>{p.title}</option>)}
          </select>
        </label>
        {preview ? (
          <PageView page={page} assetBase={ASSETS} />
        ) : (
          <fieldset disabled={busy} className="blocks">
            <details className="panel">
              <summary>Site and theme</summary>
              <Field label="Name" value={content.name} onChange={(name) => edit((c) => ({ ...c, name }))} />
              <label className="field">Theme preset
                <select value="" onChange={(e) => edit((c) => ({ ...c, theme: { ...THEMES[e.target.value] } }))}>
                  <option value="" disabled>choose…</option>
                  <ThemeOptions />
                </select>
              </label>
              <div className="colors">
                {(['bg', 'panel', 'text', 'accent', 'muted'] as const).map((key) => (
                  <label key={key}>{key}
                    <input type="color" value={content.theme[key]} onChange={(e) => edit((c) => ({ ...c, theme: { ...c.theme, [key]: e.target.value } }))} />
                  </label>
                ))}
                {[0, 1, 2].map((n) => (
                  <label key={n}>glow {n + 1}
                    <input type="color" value={(content.theme.glow ?? [content.theme.accent, content.theme.accent, content.theme.muted])[n]}
                      onChange={(e) => edit((c) => {
                        const glow = [...(c.theme.glow ?? [c.theme.accent, c.theme.accent, c.theme.muted])]
                        glow[n] = e.target.value
                        return { ...c, theme: { ...c.theme, glow } }
                      })} />
                  </label>
                ))}
              </div>
            </details>

            <details className="panel">
              <summary>Page settings</summary>
              <Field label="Title" value={page.title} onChange={(title) => editPage((p) => ({ ...p, title }))} />
              <Field label="Address (a-z, 0-9, -)" value={page.slug}
                onChange={(slug) => editPage((p) => ({ ...p, slug: slug.toLowerCase().replace(/[^a-z0-9-]/g, '-') }))} />
              <label className="field">Columns (desktop)
                <select value={page.columns} onChange={(e) => editPage((p) => ({ ...p, columns: e.target.value === '2' ? 2 : 1 }))}>
                  <option value="1">1</option>
                  <option value="2">2</option>
                </select>
              </label>
              <div className="actions">
                <button type="button" disabled={at === 0} onClick={() => { edit((c) => ({ ...c, pages: move(c.pages, at, -1) })); setIndex(at - 1) }}>move left</button>
                <button type="button" disabled={at === content.pages.length - 1} onClick={() => { edit((c) => ({ ...c, pages: move(c.pages, at, 1) })); setIndex(at + 1) }}>move right</button>
                <button type="button" disabled={content.pages.length === 1 || duplicate}
                  onClick={() => confirm(`Remove page "${page.title}"?`) && edit((c) => removePage(c, page.slug))}>remove page</button>
              </div>
            </details>
            <button type="button" onClick={addPage}>+ new page</button>

            {page.blocks.map((block, i) => (
              <details className="panel" key={`${at}-${i}`}>
                <summary>{i + 1}. {block.type}{block.title ? `: ${block.title}` : ''}</summary>
                <RowButtons list={page.blocks} index={i} onChange={setBlocks} />
                <BlockEditor block={block} assetBase={ASSETS} onUpload={(files) => upload(i, files)}
                  onChange={(next) => setBlocks(page.blocks.map((b, j) => (j === i ? next : b)))} />
              </details>
            ))}
            <label className="field">Add a block
              <select value="" onChange={(e) => setBlocks([...page.blocks, emptyBlock(e.target.value as Block['type'])])}>
                <option value="" disabled>choose a type…</option>
                {BLOCK_TYPES.map((t) => <option key={t}>{t}</option>)}
              </select>
            </label>
          </fieldset>
        )}
      </main>
    </>
  )
}
