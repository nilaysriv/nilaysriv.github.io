import type { ReactNode } from 'react'
import type { Block } from '../content'
import { move } from './edit'

export function RowButtons<T>({ list, index, onChange }: { list: T[]; index: number; onChange: (list: T[]) => void }) {
  return (
    <span className="row-buttons">
      <button type="button" aria-label="Move up" disabled={index === 0} onClick={() => onChange(move(list, index, -1))}>↑</button>
      <button type="button" aria-label="Move down" disabled={index === list.length - 1} onClick={() => onChange(move(list, index, 1))}>↓</button>
      <button type="button" aria-label="Remove" onClick={() => onChange(list.filter((_, i) => i !== index))}>✕</button>
    </span>
  )
}

export function Field({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return <label className="field">{label}<input value={value} onChange={(e) => onChange(e.target.value)} /></label>
}

function Area({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="field">{label}
      <textarea rows={Math.min(12, value.split('\n').length + 2)} value={value} onChange={(e) => onChange(e.target.value)} />
    </label>
  )
}

const Lines = ({ label, value, onChange }: { label: string; value: string[]; onChange: (value: string[]) => void }) => (
  <Area label={`${label} (one per line)`} value={value.join('\n')} onChange={(v) => onChange(v.split('\n'))} />
)

function Rows<T>({ list, onChange, add, render }: {
  list: T[]; onChange: (list: T[]) => void; add: T; render: (item: T, set: (item: T) => void) => ReactNode
}) {
  return (
    <>
      {list.map((item, i) => (
        <div className="row" key={i}>
          {render(item, (next) => onChange(list.map((x, j) => (j === i ? next : x))))}
          <RowButtons list={list} index={i} onChange={onChange} />
        </div>
      ))}
      <button type="button" onClick={() => onChange([...list, add])}>+ add</button>
    </>
  )
}

export function emptyBlock(type: Block['type']): Block {
  switch (type) {
    case 'text': return { type, body: '' }
    case 'list': return { type, items: [] }
    case 'tags': return { type, groups: [] }
    case 'timeline': return { type, entries: [] }
    case 'links': return { type, links: [] }
    case 'gallery': return { type, images: [] }
  }
}

function Body({ block, onChange, assetBase, onUpload }: Props) {
  switch (block.type) {
    case 'text':
      return <Area label="Text" value={block.body} onChange={(body) => onChange({ ...block, body })} />
    case 'list':
      return <Lines label="Items" value={block.items} onChange={(items) => onChange({ ...block, items })} />
    case 'tags':
      return (
        <Rows list={block.groups} add={{ label: '', tags: [] }} onChange={(groups) => onChange({ ...block, groups })}
          render={(g, set) => (
            <>
              <Field label="Group" value={g.label} onChange={(label) => set({ ...g, label })} />
              <Lines label="Tags" value={g.tags} onChange={(tags) => set({ ...g, tags })} />
            </>
          )} />
      )
    case 'timeline':
      return (
        <Rows list={block.entries} add={{ role: '', org: '', period: '', bullets: [] }} onChange={(entries) => onChange({ ...block, entries })}
          render={(e, set) => (
            <>
              <Field label="Role" value={e.role} onChange={(role) => set({ ...e, role })} />
              <Field label="Organisation" value={e.org} onChange={(org) => set({ ...e, org })} />
              <Field label="Period" value={e.period} onChange={(period) => set({ ...e, period })} />
              <Lines label="Bullets" value={e.bullets} onChange={(bullets) => set({ ...e, bullets })} />
            </>
          )} />
      )
    case 'links':
      return (
        <Rows list={block.links} add={{ label: '', url: 'https://' }} onChange={(links) => onChange({ ...block, links })}
          render={(l, set) => (
            <>
              <Field label="Label" value={l.label} onChange={(label) => set({ ...l, label })} />
              <Field label="URL" value={l.url} onChange={(url) => set({ ...l, url })} />
            </>
          )} />
      )
    case 'gallery':
      return (
        <>
          {block.images.map((img, i) => (
            <div className="row image-row" key={i}>
              <img src={assetBase + img.src} alt="" loading="lazy" />
              <Field label="Description" value={img.alt}
                onChange={(alt) => onChange({ ...block, images: block.images.map((x, j) => (j === i ? { ...x, alt } : x)) })} />
              <RowButtons list={block.images} index={i} onChange={(images) => onChange({ ...block, images })} />
            </div>
          ))}
          <label className="field">Upload images
            <input type="file" accept="image/*,.heic,.heif" multiple onChange={(e) => {
              const files = [...(e.target.files ?? [])]
              e.target.value = ''
              if (files.length) onUpload(files)
            }} />
          </label>
        </>
      )
  }
}

interface Props {
  block: Block
  assetBase: string
  onChange: (block: Block) => void
  onUpload: (files: File[]) => void
}

export function BlockEditor(props: Props) {
  const { block, onChange } = props
  return (
    <>
      <Field label="Title (optional)" value={block.title ?? ''} onChange={(title) => onChange({ ...block, title: title || undefined })} />
      <Body {...props} />
    </>
  )
}
