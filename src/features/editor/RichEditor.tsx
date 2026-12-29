import type { Align, RichBlock, RichDoc, Span } from '../../types/proposal'
import { createId } from '../../lib/ids'
import { htmlToDoc, spansText } from '../../lib/richtext'

function updateBlock(doc: RichDoc, id: string, patch: Partial<RichBlock>): RichDoc {
  return {
    blocks: doc.blocks.map((block) => (block.id === id ? ({ ...block, ...patch } as RichBlock) : block)),
  }
}

export function RichEditor({
  value,
  onChange,
  label,
}: {
  value: RichDoc
  onChange: (doc: RichDoc) => void
  label: string
}) {
  const setSpans = (block: RichBlock, text: string) => {
    if (block.type === 'heading' || block.type === 'paragraph' || block.type === 'quote') {
      const current = block.spans[0] ?? { text: '' }
      onChange(updateBlock(value, block.id, { spans: [{ ...current, text }] } as Partial<RichBlock>))
    }
  }

  const toggle = (block: RichBlock, key: 'bold' | 'italic' | 'underline') => {
    if (block.type !== 'heading' && block.type !== 'paragraph' && block.type !== 'quote') return
    const spans: Span[] = block.spans.map((span) => ({ ...span, [key]: !span[key] }))
    onChange(updateBlock(value, block.id, { spans } as Partial<RichBlock>))
  }

  const setAlign = (block: RichBlock, align: Align) => {
    if (block.type !== 'heading' && block.type !== 'paragraph') return
    onChange(updateBlock(value, block.id, { align } as Partial<RichBlock>))
  }

  const add = (block: RichBlock) => onChange({ blocks: [...value.blocks, block] })

  return (
    <div className="field">
      <div className="label">{label}</div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
        <button className="btn btn-secondary btn-small" type="button" onClick={() => add({ id: createId('blk'), type: 'heading', level: 2, align: 'left', spans: [{ text: 'Heading' }] })}>Heading</button>
        <button className="btn btn-secondary btn-small" type="button" onClick={() => add({ id: createId('blk'), type: 'paragraph', align: 'left', spans: [{ text: '' }] })}>Paragraph</button>
        <button className="btn btn-secondary btn-small" type="button" onClick={() => add({ id: createId('blk'), type: 'list', ordered: false, items: [[{ text: 'List item' }]] })}>Bullets</button>
        <button className="btn btn-secondary btn-small" type="button" onClick={() => add({ id: createId('blk'), type: 'list', ordered: true, items: [[{ text: 'List item' }]] })}>Numbers</button>
        <button className="btn btn-secondary btn-small" type="button" onClick={() => add({ id: createId('blk'), type: 'quote', spans: [{ text: 'Quote' }] })}>Quote</button>
        <button className="btn btn-secondary btn-small" type="button" onClick={() => add({ id: createId('blk'), type: 'divider' })}>Divider</button>
        <button className="btn btn-secondary btn-small" type="button" onClick={() => add({ id: createId('blk'), type: 'table', header: true, rows: [['Column', 'Column'], ['', '']] })}>Table</button>
      </div>
      <div style={{ display: 'grid', gap: 8 }}>
        {value.blocks.map((block) => (
          <div key={block.id} className="surface" style={{ padding: 8, boxShadow: 'none' }}>
            {block.type === 'heading' || block.type === 'paragraph' || block.type === 'quote' ? (
              <>
                <div style={{ display: 'flex', gap: 4, marginBottom: 6 }}>
                  <button className="btn btn-ghost btn-small" type="button" onClick={() => toggle(block, 'bold')}>B</button>
                  <button className="btn btn-ghost btn-small" type="button" onClick={() => toggle(block, 'italic')}>I</button>
                  <button className="btn btn-ghost btn-small" type="button" onClick={() => toggle(block, 'underline')}>U</button>
                  {block.type !== 'quote' ? (
                    <>
                      <button className="btn btn-ghost btn-small" type="button" onClick={() => setAlign(block, 'left')}>Left</button>
                      <button className="btn btn-ghost btn-small" type="button" onClick={() => setAlign(block, 'center')}>Center</button>
                      <button className="btn btn-ghost btn-small" type="button" onClick={() => setAlign(block, 'right')}>Right</button>
                    </>
                  ) : null}
                </div>
                <textarea
                  className="textarea"
                  value={spansText(block.spans)}
                  onChange={(event) => setSpans(block, event.target.value)}
                  onPaste={(event) => {
                    const html = event.clipboardData.getData('text/html')
                    if (!html) return
                    event.preventDefault()
                    const pasted = htmlToDoc(html)
                    onChange({ blocks: [...value.blocks.filter((item) => item.id !== block.id), ...pasted.blocks] })
                  }}
                />
                {block.type !== 'quote' ? (
                  <input
                    className="input"
                    style={{ marginTop: 6 }}
                    placeholder="Link URL (optional)"
                    value={block.spans[0]?.href ?? ''}
                    onChange={(event) => {
                      const href = event.target.value
                      onChange(updateBlock(value, block.id, { spans: [{ ...(block.spans[0] ?? { text: '' }), href }] } as Partial<RichBlock>))
                    }}
                  />
                ) : null}
              </>
            ) : null}
            {block.type === 'list' ? (
              <textarea
                className="textarea"
                value={block.items.map((item) => spansText(item)).join('\n')}
                onChange={(event) => {
                  const items = event.target.value.split('\n').map((line) => [{ text: line }])
                  onChange(updateBlock(value, block.id, { items } as Partial<RichBlock>))
                }}
              />
            ) : null}
            {block.type === 'table' ? (
              <textarea
                className="textarea"
                value={block.rows.map((row) => row.join('\t')).join('\n')}
                onChange={(event) => {
                  const rows = event.target.value.split('\n').map((line) => line.split('\t'))
                  onChange(updateBlock(value, block.id, { rows } as Partial<RichBlock>))
                }}
              />
            ) : null}
            {block.type === 'divider' ? <div className="muted">Divider</div> : null}
            <button
              className="btn btn-ghost btn-small"
              type="button"
              onClick={() => onChange({ blocks: value.blocks.filter((item) => item.id !== block.id) })}
            >
              Remove block
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}
