import { useEffect, useState } from 'react'
import { Admin } from './admin/Admin'
import { parseContent, type Content } from './content'
import { PageView } from './PageView'
import { pageFor } from './route'
import { TerminalBar } from './TerminalBar'
import { applyTheme } from './theme'
import { THEMES } from './themes'

type ThemeName = keyof typeof THEMES

function useHash() {
  const [hash, setHash] = useState(location.hash)
  useEffect(() => {
    const update = () => setHash(location.hash)
    addEventListener('hashchange', update)
    return () => removeEventListener('hashchange', update)
  }, [])
  return hash
}

function Site() {
  const hash = useHash()
  const [content, setContent] = useState<Content>()
  const [error, setError] = useState('')
  const [themeName, setThemeName] = useState(() => localStorage.getItem('theme') ?? '')

  useEffect(() => {
    fetch('/content.json', { cache: 'no-cache' })
      .then((r) => {
        if (!r.ok) throw new Error(`content.json: HTTP ${r.status}`)
        return r.json()
      })
      .then((json) => setContent(parseContent(json)))
      .catch((e: Error) => setError(e.message))
  }, [])

  useEffect(() => {
    if (!content) return
    applyTheme(Object.hasOwn(THEMES, themeName) ? THEMES[themeName as ThemeName] : content.theme)
  }, [content, themeName])

  if (error) return <p className="status">error: {error}</p>
  if (!content) return <p className="status">loading…</p>
  const page = pageFor(hash, content)

  return (
    <>
      <header className="bar">
        <span className="prompt-label">visitor@{content.name.split(' ')[0].toLowerCase()}:~/{page.slug}$</span>
        <nav>
          {content.pages.map((p) => (
            <a key={p.slug} href={`#/${p.slug}`} aria-current={p === page ? 'page' : undefined}>{p.title}</a>
          ))}
        </nav>
      </header>
      <main>
        <h1>{page.slug === content.pages[0].slug ? content.name : page.title}</h1>
        <PageView page={page} assetBase="/" />
      </main>
      <TerminalBar
        content={content}
        onTheme={(name) => {
          if (name === 'default') localStorage.removeItem('theme')
          else localStorage.setItem('theme', name)
          setThemeName(name)
        }}
      />
    </>
  )
}

export function App() {
  const hash = useHash()
  return hash === '#/admin' ? <Admin /> : <Site />
}
