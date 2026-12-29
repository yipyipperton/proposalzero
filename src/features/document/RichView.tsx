import type { RichDoc, Span } from '../../types/proposal'
import { isSafeHref } from '../../lib/richtext'
import { useAppStore } from '../../store/appStore'
import { useEffect, useState } from 'react'

function SpanView({ span }: { span: Span }) {
  let node: React.ReactNode = span.text
  if (span.bold) node = <strong>{node}</strong>
  if (span.italic) node = <em>{node}</em>
  if (span.underline) node = <u>{node}</u>
  if (span.href && isSafeHref(span.href)) {
    node = (
      <a href={span.href} target="_blank" rel="noreferrer noopener">
        {node}
      </a>
    )
  }
  return <>{node}</>
}

function AssetImage({ assetId, alt, widthPct }: { assetId: string; alt: string; widthPct: number }) {
  const ensure = useAppStore((state) => state.ensureAssetUrl)
  const cached = useAppStore((state) => state.assetUrls[assetId])
  const [url, setUrl] = useState(cached ?? '')
  useEffect(() => {
    let active = true
    void ensure(assetId).then((value) => {
      if (active && value) setUrl(value)
    })
    return () => {
      active = false
    }
  }, [assetId, ensure])
  if (!url) return null
  return <img className="doc-block-image" src={url} alt={alt} style={{ width: `${widthPct}%` }} />
}

export function RichView({ doc }: { doc: RichDoc }) {
  return (
    <div>
      {doc.blocks.map((block) => {
        if (block.type === 'heading') {
          const Tag = block.level === 1 ? 'h3' : block.level === 3 ? 'h5' : 'h4'
          return (
            <Tag key={block.id} className={`doc-h doc-align-${block.align}`} style={{ fontSize: block.level === 1 ? 18 : 15 }}>
              {block.spans.map((span, index) => (
                <SpanView key={index} span={span} />
              ))}
            </Tag>
          )
        }
        if (block.type === 'paragraph') {
          return (
            <p key={block.id} className={`doc-p doc-align-${block.align}`}>
              {block.spans.map((span, index) => (
                <SpanView key={index} span={span} />
              ))}
            </p>
          )
        }
        if (block.type === 'quote') {
          return (
            <blockquote key={block.id} className="doc-quote">
              {block.spans.map((span, index) => (
                <SpanView key={index} span={span} />
              ))}
            </blockquote>
          )
        }
        if (block.type === 'list') {
          const List = block.ordered ? 'ol' : 'ul'
          return (
            <List key={block.id} className="doc-list">
              {block.items.map((item, index) => (
                <li key={index}>
                  {item.map((span, spanIndex) => (
                    <SpanView key={spanIndex} span={span} />
                  ))}
                </li>
              ))}
            </List>
          )
        }
        if (block.type === 'divider') return <hr key={block.id} className="doc-rule" />
        if (block.type === 'image') {
          return <AssetImage key={block.id} assetId={block.assetId} alt={block.alt} widthPct={block.widthPct} />
        }
        return (
          <table key={block.id} className="doc-table lined">
            <tbody>
              {block.rows.map((row, rowIndex) => (
                <tr key={rowIndex}>
                  {row.map((cell, cellIndex) =>
                    block.header && rowIndex === 0 ? <th key={cellIndex}>{cell}</th> : <td key={cellIndex}>{cell}</td>,
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        )
      })}
    </div>
  )
}
