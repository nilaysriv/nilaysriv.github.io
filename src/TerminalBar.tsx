import { useEffect, useRef, useState, type FormEvent } from 'react'
import type { Content } from './content'
import { run } from './terminal'
import type { THEMES } from './themes'

const CHIPS = ['help', 'ls', 'clear', 'theme default', 'theme amoled', 'theme dracula', 'theme matrix', 'theme light']

export function TerminalBar({ content, onTheme }: { content: Content; onTheme: (name: keyof typeof THEMES | 'default') => void }) {
  const [input, setInput] = useState('')
  const [output, setOutput] = useState<string[]>([])
  const log = useRef<HTMLPreElement>(null)

  useEffect(() => {
    log.current?.scrollTo(0, log.current.scrollHeight)
  }, [output])

  const execute = (command: string) => {
    const action = run(command, content)
    if (action.kind === 'clear') return setOutput([])
    const lines = action.kind === 'print' ? action.lines : []
    setOutput((old) => [...old, `$ ${command}`, ...lines])
    if (action.kind === 'go') location.hash = `#/${action.slug}`
    if (action.kind === 'theme') onTheme(action.name)
    if (action.kind === 'open') {
      if (action.url.startsWith('mailto:')) location.href = action.url
      else window.open(action.url, '_blank', 'noopener,noreferrer')
    }
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (input.trim()) execute(input)
    setInput('')
  }

  return (
    <footer className="terminal">
      {output.length > 0 && <pre ref={log} aria-live="polite">{output.join('\n')}</pre>}
      <div className="chips">
        {CHIPS.map((c) => <button key={c} type="button" onClick={() => execute(c)}>{c}</button>)}
      </div>
      <form onSubmit={submit}>
        <label htmlFor="cmd">$</label>
        <input id="cmd" value={input} onChange={(e) => setInput(e.target.value)} placeholder="type help"
          autoComplete="off" autoCapitalize="off" spellCheck={false} />
      </form>
    </footer>
  )
}
