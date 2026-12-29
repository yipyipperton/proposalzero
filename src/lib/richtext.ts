import type { Align, RichBlock, RichDoc, Span } from '../types/proposal'
import { createId } from './ids'

export function emptyDoc(): RichDoc {
  return { blocks: [paragraph('')] }
}

export function paragraph(text: string, align: Align = 'left'): RichBlock {
  return { id: createId('blk'), type: 'paragraph', align, spans: [{ text }] }
}

export function heading(text: string, level: 1 | 2 | 3 = 2): RichBlock {
  return { id: createId('blk'), type: 'heading', level, align: 'left', spans: [{ text }] }
}

export function bullets(items: string[]): RichBlock {
  return {
    id: createId('blk'),
    type: 'list',
    ordered: false,
    items: items.map((item) => [{ text: item }]),
  }
}

export function numbered(items: string[]): RichBlock {
  return {
    id: createId('blk'),
    type: 'list',
    ordered: true,
    items: items.map((item) => [{ text: item }]),
  }
}

export function quote(text: string): RichBlock {
  return { id: createId('blk'), type: 'quote', spans: [{ text }] }
}

export function divider(): RichBlock {
  return { id: createId('blk'), type: 'divider' }
}

export function docFromParagraphs(paragraphs: string[]): RichDoc {
  return { blocks: paragraphs.map((text) => paragraph(text)) }
}

export function docFromMixed(blocks: RichBlock[]): RichDoc {
  return { blocks }
}

export function plainText(doc: RichDoc | undefined): string {
  if (!doc) return ''
  return doc.blocks
    .map((block) => {
      if (block.type === 'divider') return ''
      if (block.type === 'image') return block.alt
      if (block.type === 'table') return block.rows.map((row) => row.join(' ')).join('\n')
      if (block.type === 'list') return block.items.map((item) => spansText(item)).join('\n')
      return spansText(block.spans)
    })
    .filter(Boolean)
    .join('\n')
}

export function spansText(spans: Span[]): string {
  return spans.map((span) => span.text).join('')
}

export function isSafeHref(href: string): boolean {
  const value = href.trim()
  if (!value) return false
  if (value.startsWith('#') || value.startsWith('/')) return true
  try {
    const url = new URL(value)
    return url.protocol === 'http:' || url.protocol === 'https:' || url.protocol === 'mailto:'
  } catch {
    return false
  }
}

export function sanitizeSpans(spans: Span[]): Span[] {
  return spans
    .map((span) => ({
      text: String(span.text ?? ''),
      bold: Boolean(span.bold),
      italic: Boolean(span.italic),
      underline: Boolean(span.underline),
      href: span.href && isSafeHref(span.href) ? span.href.trim() : undefined,
    }))
    .filter((span) => span.text.length > 0 || span.href)
}

const ALIGNS: Align[] = ['left', 'center', 'right']

export function sanitizeDoc(input: unknown): RichDoc {
  if (!input || typeof input !== 'object' || !('blocks' in input) || !Array.isArray((input as RichDoc).blocks)) {
    return emptyDoc()
  }
  const blocks: RichBlock[] = []
  for (const raw of (input as RichDoc).blocks) {
    if (!raw || typeof raw !== 'object' || !('type' in raw)) continue
    const id = typeof raw.id === 'string' && raw.id ? raw.id : createId('blk')
    if (raw.type === 'paragraph' || raw.type === 'heading' || raw.type === 'quote') {
      const align = ALIGNS.includes((raw as { align?: Align }).align as Align)
        ? ((raw as { align: Align }).align)
        : 'left'
      const spans = sanitizeSpans(Array.isArray((raw as { spans?: Span[] }).spans) ? (raw as { spans: Span[] }).spans : [])
      if (raw.type === 'heading') {
        const level = raw.level === 1 || raw.level === 3 ? raw.level : 2
        blocks.push({ id, type: 'heading', level, align, spans })
      } else if (raw.type === 'quote') {
        blocks.push({ id, type: 'quote', spans })
      } else {
        blocks.push({ id, type: 'paragraph', align, spans })
      }
    } else if (raw.type === 'list') {
      const items = Array.isArray(raw.items)
        ? raw.items.map((item) => sanitizeSpans(Array.isArray(item) ? item : []))
        : []
      blocks.push({ id, type: 'list', ordered: Boolean(raw.ordered), items })
    } else if (raw.type === 'divider') {
      blocks.push({ id, type: 'divider' })
    } else if (raw.type === 'image' && typeof raw.assetId === 'string') {
      blocks.push({
        id,
        type: 'image',
        assetId: raw.assetId,
        alt: typeof raw.alt === 'string' ? raw.alt.slice(0, 200) : '',
        widthPct: Math.min(100, Math.max(20, Number(raw.widthPct) || 100)),
        align: ALIGNS.includes(raw.align) ? raw.align : 'left',
      })
    } else if (raw.type === 'table' && Array.isArray(raw.rows)) {
      const rows = raw.rows
        .slice(0, 40)
        .map((row) => (Array.isArray(row) ? row.slice(0, 8).map((cell) => String(cell ?? '').slice(0, 500)) : []))
      blocks.push({ id, type: 'table', header: Boolean(raw.header), rows })
    }
  }
  return { blocks: blocks.length ? blocks : emptyDoc().blocks }
}

export function htmlToDoc(html: string): RichDoc {
  const parser = new DOMParser()
  const doc = parser.parseFromString(html, 'text/html')
  const blocks: RichBlock[] = []

  const walk = (node: Node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      const text = node.textContent?.replace(/\s+/g, ' ') ?? ''
      if (text.trim()) blocks.push(paragraph(text.trim()))
      return
    }
    if (!(node instanceof HTMLElement)) return
    const tag = node.tagName.toLowerCase()
    if (tag === 'script' || tag === 'style' || tag === 'iframe' || tag === 'object') return
    if (tag === 'h1' || tag === 'h2' || tag === 'h3') {
      blocks.push({
        id: createId('blk'),
        type: 'heading',
        level: tag === 'h1' ? 1 : tag === 'h3' ? 3 : 2,
        align: 'left',
        spans: collectSpans(node),
      })
      return
    }
    if (tag === 'p' || tag === 'div') {
      const spans = collectSpans(node)
      if (spansText(spans).trim()) blocks.push({ id: createId('blk'), type: 'paragraph', align: 'left', spans })
      return
    }
    if (tag === 'blockquote') {
      blocks.push({ id: createId('blk'), type: 'quote', spans: collectSpans(node) })
      return
    }
    if (tag === 'ul' || tag === 'ol') {
      const items = Array.from(node.querySelectorAll(':scope > li')).map((li) => collectSpans(li))
      blocks.push({ id: createId('blk'), type: 'list', ordered: tag === 'ol', items })
      return
    }
    if (tag === 'hr') {
      blocks.push(divider())
      return
    }
    if (tag === 'table') {
      const rows = Array.from(node.querySelectorAll('tr')).map((tr) =>
        Array.from(tr.querySelectorAll('th,td')).map((cell) => cell.textContent?.trim() ?? ''),
      )
      blocks.push({ id: createId('blk'), type: 'table', header: Boolean(node.querySelector('th')), rows })
      return
    }
    Array.from(node.childNodes).forEach(walk)
  }

  Array.from(doc.body.childNodes).forEach(walk)
  return sanitizeDoc({ blocks })
}

function collectSpans(root: Node): Span[] {
  const spans: Span[] = []
  const visit = (node: Node, marks: Omit<Span, 'text'>) => {
    if (node.nodeType === Node.TEXT_NODE) {
      const text = node.textContent ?? ''
      if (text) spans.push({ text, ...marks })
      return
    }
    if (!(node instanceof HTMLElement)) return
    const tag = node.tagName.toLowerCase()
    if (tag === 'script' || tag === 'style') return
    const next = { ...marks }
    if (tag === 'strong' || tag === 'b') next.bold = true
    if (tag === 'em' || tag === 'i') next.italic = true
    if (tag === 'u') next.underline = true
    if (tag === 'a') {
      const href = node.getAttribute('href') ?? ''
      if (isSafeHref(href)) next.href = href
    }
    if (tag === 'br') {
      spans.push({ text: '\n', ...marks })
      return
    }
    Array.from(node.childNodes).forEach((child) => visit(child, next))
  }
  visit(root, {})
  return sanitizeSpans(spans)
}
