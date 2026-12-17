import { useEffect, useState } from 'react'
import { Admin } from './admin/Admin'
import { parseContent, type Content } from './content'
import { PageView } from './PageView'
import { pageFor } from './route'
import { TerminalBar } from './TerminalBar'
import { applyTheme } from './theme'
import { ThemeOptions } from './ThemeOptions'
import { THEMES } from './themes'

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
    applyTheme(Object.hasOwn(THEMES, themeName) ? THEMES[themeName] : content.theme)
  }, [content, themeName])

  if (error) return <p className="status">error: {error}</p>
  if (!content) return <p className="status">loading…</p>
  const page = pageFor(hash, content)
  const chooseTheme = (name: string) => {
    if (name === 'default') localStorage.removeItem('theme')
    else localStorage.setItem('theme', name)
    setThemeName(name)
  }

  return (
    <>
      <header className="bar">
        <span className="prompt-label">visitor@{content.name.split(' ')[0].toLowerCase()}:~/{page.slug}$</span>
        <nav>
          {content.pages.map((p) => (
            <a key={p.slug} href={`#/${p.slug}`} aria-current={p === page ? 'page' : undefined}>{p.title}</a>
          ))}
        </nav>
        <select className="theme-picker" aria-label="Color scheme" value={Object.hasOwn(THEMES, themeName) ? themeName : 'default'}
          onChange={(e) => chooseTheme(e.target.value)}>
          <option value="default">default colors</option>
          <ThemeOptions />
        </select>
      </header>
      <main key={page.slug}>
        <h1>{page.slug === content.pages[0].slug ? content.name : page.title}</h1>
        <PageView page={page} assetBase="/" />
      </main>
      <TerminalBar
        content={content}
        onTheme={chooseTheme}
      />
    </>
  )
}

export function App() {
  const hash = useHash()
  return hash === '#/admin-controls' ? <Admin /> : <Site />
}
