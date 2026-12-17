import { isSafeUrl, type Block, type Page } from './content'

function BlockView({ block, assetBase }: { block: Block; assetBase: string }) {
  switch (block.type) {
    case 'text':
      return <p className="text">{block.body}</p>
    case 'list':
      return <ul>{block.items.map((item, i) => <li key={i}>{item}</li>)}</ul>
    case 'tags':
      return (
        <dl>
          {block.groups.map((g, i) => (
            <div key={i}>
              <dt>{g.label}:</dt>
              <dd>{g.tags.map((t, j) => <span className="tag" key={j}>{t}</span>)}</dd>
            </div>
          ))}
        </dl>
      )
    case 'timeline':
      return (
        <ol className="log">
          {block.entries.map((e, i) => (
            <li key={i}>
              <h3>{e.role}</h3>
              <p className="muted">{e.org} · {e.period}</p>
              {e.bullets.length > 0 && <ul>{e.bullets.map((b, j) => <li key={j}>{b}</li>)}</ul>}
            </li>
          ))}
        </ol>
      )
    case 'links':
      return (
        <div className="links">
          {block.links.filter((l) => isSafeUrl(l.url)).map((l, i) => (
            <a className="button" key={i} href={l.url} target="_blank" rel="noopener noreferrer">{l.label} ↗</a>
          ))}
        </div>
      )
    case 'gallery':
      return (
        <div className="gallery">
          {block.images.map((img, i) => (
            <a key={i} href={assetBase + img.src} target="_blank" rel="noopener noreferrer">
              <img src={assetBase + img.src} alt={img.alt} loading="lazy" />
            </a>
          ))}
        </div>
      )
  }
}

export function PageView({ page, assetBase }: { page: Page; assetBase: string }) {
  return (
    <div className={`blocks columns-${page.columns}`}>
      {page.blocks.map((block, i) => (
        <section className="panel" key={`${page.slug}-${i}`}>
          <div className="panel-title">{block.title ?? `${page.slug}.${block.type}`}</div>
          <BlockView block={block} assetBase={assetBase} />
        </section>
      ))}
    </div>
  )
}
