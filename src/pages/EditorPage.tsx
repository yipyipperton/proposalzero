import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  DndContext,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import { SortableContext, arrayMove, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { ArrowLeft, Copy, Eye, Redo2, Settings2, Trash2, Undo2 } from 'lucide-react'
import { useAppStore } from '../store/appStore'
import { DocumentPages } from '../features/document/DocumentPages'
import { ScaledFrame } from '../components/ScaledFrame'
import { pagePixels } from '../features/document/pageSize'
import { ExportButton } from '../features/export/ExportButton'
import { RichEditor } from '../features/editor/RichEditor'
import { TEMPLATES } from '../data/templates'
import { FONT_OPTIONS, DESIGN_PRESETS, createSection } from '../data/defaults'
import { createId } from '../lib/ids'
import { formatMajorInput, parseMajorInput } from '../lib/money'
import { calculatePricing } from '../lib/pricing'
import { validatePayments } from '../lib/payments'
import { prepareImage } from '../lib/images'
import type { Proposal, Section, TemplateId } from '../types/proposal'
import { CURRENCIES } from '../types/proposal'

function SortableSection({
  section,
  active,
  onSelect,
  onMove,
}: {
  section: Section
  active: boolean
  onSelect: () => void
  onMove: (direction: -1 | 1) => void
}) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: section.id })
  return (
    <div ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition }}>
      <div className={`section-row ${active ? 'active' : ''} ${section.hidden ? 'hidden-section' : ''}`}>
        <button className="btn btn-ghost btn-small" type="button" aria-label={`Drag ${section.title}`} {...attributes} {...listeners}>⋮⋮</button>
        <button className="btn btn-ghost" type="button" style={{ flex: 1, justifyContent: 'flex-start', minHeight: 44 }} onClick={onSelect}>
          {section.title}
        </button>
        <button className="icon-btn" type="button" aria-label={`Move ${section.title} up`} onClick={() => onMove(-1)}>↑</button>
        <button className="icon-btn" type="button" aria-label={`Move ${section.title} down`} onClick={() => onMove(1)}>↓</button>
      </div>
    </div>
  )
}

export default function EditorPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const current = useAppStore((state) => state.current)
  const openProposal = useAppStore((state) => state.openProposal)
  const updateCurrent = useAppStore((state) => state.updateCurrent)
  const undo = useAppStore((state) => state.undo)
  const redo = useAppStore((state) => state.redo)
  const saveNow = useAppStore((state) => state.saveNow)
  const saveState = useAppStore((state) => state.saveState)
  const switchTemplate = useAppStore((state) => state.switchTemplate)
  const resetDesign = useAppStore((state) => state.resetDesign)
  const storeAsset = useAppStore((state) => state.storeAsset)
  const toast = useAppStore((state) => state.toast)
  const clients = useAppStore((state) => state.clients)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [mobileMode, setMobileMode] = useState<'edit' | 'preview'>('edit')
  const [sectionsOpen, setSectionsOpen] = useState(false)
  const [inspectorOpen, setInspectorOpen] = useState(true)
  const [previewOnly, setPreviewOnly] = useState(false)
  const [zoom, setZoom] = useState(1)
  const [fit, setFit] = useState(true)
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }))

  useEffect(() => {
    if (!id) return
    void openProposal(id).then((proposal) => {
      if (!proposal) navigate('/dashboard')
      else setSelectedId(proposal.sections[0]?.id ?? null)
    })
  }, [id, openProposal, navigate])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const meta = event.metaKey || event.ctrlKey
      const target = event.target as HTMLElement | null
      const typing = target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')
      if (meta && event.key.toLowerCase() === 's') {
        event.preventDefault()
        void saveNow()
      } else if (meta && event.key.toLowerCase() === 'z' && !event.shiftKey) {
        if (typing) return
        event.preventDefault()
        undo()
      } else if (meta && (event.key.toLowerCase() === 'y' || (event.key.toLowerCase() === 'z' && event.shiftKey))) {
        if (typing) return
        event.preventDefault()
        redo()
      } else if (meta && event.key.toLowerCase() === 'p') {
        event.preventDefault()
        window.print()
      } else if (event.key === 'Escape') {
        setSectionsOpen(false)
        setInspectorOpen(false)
        setPreviewOnly(false)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [redo, saveNow, undo])

  const proposal = current
  const selected = proposal?.sections.find((section) => section.id === selectedId) ?? proposal?.sections[0]
  const size = proposal ? pagePixels(proposal.pageSize) : { width: 794, height: 1123 }
  const totals = useMemo(() => (proposal ? calculatePricing(proposal.pricing) : null), [proposal])

  if (!proposal || !selected) {
    return <div className="page-wrap" style={{ padding: 32 }}>Loading proposal…</div>
  }

  const patch = (updater: (draft: Proposal) => void) => {
    updateCurrent((draft) => {
      updater(draft)
      return draft
    })
  }

  const onDragEnd = (event: DragEndEvent) => {
    const { active, over } = event
    if (!over || active.id === over.id) return
    patch((draft) => {
      const oldIndex = draft.sections.findIndex((section) => section.id === active.id)
      const newIndex = draft.sections.findIndex((section) => section.id === over.id)
      draft.sections = arrayMove(draft.sections, oldIndex, newIndex)
    })
  }

  const upload = async (file: File | undefined, target: 'logo' | 'cover') => {
    if (!file) return
    try {
      const prepared = await prepareImage(file)
      await storeAsset(prepared.asset)
      patch((draft) => {
        if (target === 'logo') draft.design.logoAssetId = prepared.asset.id
        else draft.design.coverImageAssetId = prepared.asset.id
      })
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Upload failed.', 'error')
    }
  }

  const showPreview = previewOnly || mobileMode === 'preview'

  return (
    <div className="editor-shell">
      <div className="editor-toolbar no-print">
        <Link className="icon-btn" to="/dashboard" aria-label="Back to dashboard"><ArrowLeft size={18} /></Link>
        <input
          className="input"
          style={{ maxWidth: 240 }}
          value={proposal.title}
          aria-label="Proposal name"
          onChange={(event) => patch((draft) => { draft.title = event.target.value })}
        />
        <span className="muted" aria-live="polite">
          {saveState === 'saving' ? 'Saving…' : saveState === 'error' ? 'Save failed' : saveState === 'saved' ? 'Saved' : 'Unsaved'}
        </span>
        <button className="icon-btn" type="button" aria-label="Undo" onClick={undo}><Undo2 size={16} /></button>
        <button className="icon-btn" type="button" aria-label="Redo" onClick={redo}><Redo2 size={16} /></button>
        <button className="btn btn-secondary btn-small" type="button" onClick={() => setPreviewOnly((value) => !value)}>
          <Eye size={16} /> {previewOnly ? 'Edit' : 'Preview'}
        </button>
        <select className="select" style={{ width: 150 }} aria-label="Template" value={proposal.templateId} onChange={(event) => switchTemplate(event.target.value as TemplateId)}>
          {TEMPLATES.map((template) => <option key={template.id} value={template.id}>{template.name}</option>)}
        </select>
        <button className="icon-btn" type="button" aria-label="Document settings" onClick={() => { setSelectedId(proposal.sections.find((section) => section.type === 'cover')?.id ?? selected.id); setInspectorOpen(true); setMobileMode('edit') }}>
          <Settings2 size={16} />
        </button>
        <button className="btn btn-secondary btn-small" type="button" onClick={() => window.print()}>Print</button>
        <ExportButton proposal={proposal} compact />
      </div>

      <div className="editor-body">
        <aside className={`editor-side ${sectionsOpen ? 'open' : ''}`}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <strong>Sections</strong>
            <button className="btn btn-secondary btn-small" type="button" onClick={() => patch((draft) => { draft.sections.push(createSection('custom', 'Custom section')) })}>Add</button>
          </div>
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
            <SortableContext items={proposal.sections.map((section) => section.id)} strategy={verticalListSortingStrategy}>
              {proposal.sections.map((section, index) => (
                <SortableSection
                  key={section.id}
                  section={section}
                  active={section.id === selected.id}
                  onSelect={() => { setSelectedId(section.id); setSectionsOpen(false); setMobileMode('edit'); setInspectorOpen(true) }}
                  onMove={(direction) => patch((draft) => {
                    const next = index + direction
                    if (next < 0 || next >= draft.sections.length) return
                    draft.sections = arrayMove(draft.sections, index, next)
                  })}
                />
              ))}
            </SortableContext>
          </DndContext>
        </aside>

        <main className={`editor-canvas ${showPreview ? 'is-preview' : 'is-edit'}`}>
          <div className="no-print" style={{ display: 'flex', gap: 8, marginBottom: 12, flexWrap: 'wrap' }}>
            <button className="btn btn-secondary btn-small" type="button" onClick={() => { setFit(true); setZoom(1) }}>Fit width</button>
            <button className="btn btn-secondary btn-small" type="button" onClick={() => { setFit(false); setZoom((value) => Math.max(0.5, value - 0.1)) }}>Zoom out</button>
            <button className="btn btn-secondary btn-small" type="button" onClick={() => { setFit(false); setZoom((value) => Math.min(1.4, value + 0.1)) }}>Zoom in</button>
            <span className="muted">{Math.round((fit ? 1 : zoom) * 100)}%</span>
          </div>
          <div style={{ width: fit ? '100%' : size.width * zoom, margin: '0 auto' }}>
            {fit ? (
              <ScaledFrame width={size.width}>
                <DocumentPages proposal={proposal} selectedSectionId={selected.id} onSelectSection={setSelectedId} />
              </ScaledFrame>
            ) : (
              <div style={{ transform: `scale(${zoom})`, transformOrigin: 'top left' }}>
                <DocumentPages proposal={proposal} selectedSectionId={selected.id} onSelectSection={setSelectedId} />
              </div>
            )}
          </div>
        </main>

        <aside className={`editor-inspector ${inspectorOpen && !previewOnly && mobileMode === 'edit' ? 'open' : ''}`}>
          <Inspector
            proposal={proposal}
            section={selected}
            clients={clients}
            totalsLabel={totals ? String(totals.proposalValueMinor) : ''}
            onPatch={patch}
            onUpload={upload}
            onResetDesign={resetDesign}
          />
        </aside>
      </div>

      <div className="editor-mobile-tabs no-print">
        <button type="button" className={mobileMode === 'edit' && !sectionsOpen ? 'active' : ''} onClick={() => { setMobileMode('edit'); setPreviewOnly(false); setInspectorOpen(true); setSectionsOpen(false) }}>Edit</button>
        <button type="button" className={mobileMode === 'preview' ? 'active' : ''} onClick={() => { setMobileMode('preview'); setSectionsOpen(false) }}>Preview</button>
        <button type="button" className={sectionsOpen ? 'active' : ''} onClick={() => setSectionsOpen((value) => !value)}>Sections</button>
      </div>
    </div>
  )
}

function Inspector({
  proposal,
  section,
  clients,
  onPatch,
  onUpload,
  onResetDesign,
}: {
  proposal: Proposal
  section: Section
  clients: { id: string; company: string; contactName: string; jobTitle: string; email: string; phone: string; website: string; address: string }[]
  totalsLabel: string
  onPatch: (updater: (draft: Proposal) => void) => void
  onUpload: (file: File | undefined, target: 'logo' | 'cover') => Promise<void>
  onResetDesign: () => void
}) {
  const moneyCode = proposal.currency
  return (
    <div style={{ display: 'grid', gap: 12 }}>
      <strong>{section.title}</strong>
      <label className="field">Section title
        <input className="input" value={section.title} onChange={(event) => onPatch((draft) => {
          const target = draft.sections.find((item) => item.id === section.id)
          if (target) target.title = event.target.value
        })} />
      </label>
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        <button className="btn btn-secondary btn-small" type="button" onClick={() => onPatch((draft) => {
          const target = draft.sections.find((item) => item.id === section.id)
          if (target) target.hidden = !target.hidden
        })}>{section.hidden ? 'Show' : 'Hide'}</button>
        <button className="btn btn-secondary btn-small" type="button" onClick={() => onPatch((draft) => {
          const index = draft.sections.findIndex((item) => item.id === section.id)
          const copy = structuredClone(section)
          copy.id = createId('sec')
          copy.title = `${section.title} copy`
          draft.sections.splice(index + 1, 0, copy)
        })}><Copy size={14} /> Duplicate</button>
        <button className="btn btn-secondary btn-small" type="button" onClick={() => onPatch((draft) => {
          if (draft.sections.length < 2) return
          draft.sections = draft.sections.filter((item) => item.id !== section.id)
        })}><Trash2 size={14} /> Delete</button>
      </div>

      {section.type === 'cover' ? (
        <>
          <label className="field">Subtitle<input className="input" value={proposal.coverSubtitle} onChange={(event) => onPatch((draft) => { draft.coverSubtitle = event.target.value })} /></label>
          <label className="field">Proposal date<input className="input" type="date" value={proposal.proposalDate} onChange={(event) => onPatch((draft) => { draft.proposalDate = event.target.value })} /></label>
          <label className="field">Valid until<input className="input" type="date" value={proposal.validUntil} onChange={(event) => onPatch((draft) => { draft.validUntil = event.target.value; draft.terms.validityDate = event.target.value })} /></label>
          <PartyFields title="Your business" value={proposal.sender} onChange={(party) => onPatch((draft) => { draft.sender = party })} />
          <PartyFields title="Client" value={proposal.client} onChange={(party) => onPatch((draft) => { draft.client = party; draft.acceptance.clientName = party.contactName; draft.acceptance.companyName = party.company })} />
          {clients.length ? (
            <label className="field">Reuse client
              <select className="select" defaultValue="" onChange={(event) => {
                const client = clients.find((item) => item.id === event.target.value)
                if (!client) return
                onPatch((draft) => {
                  draft.client = { company: client.company, contactName: client.contactName, jobTitle: client.jobTitle, email: client.email, phone: client.phone, website: client.website, address: client.address }
                })
              }}>
                <option value="">Choose a saved client</option>
                {clients.map((client) => <option key={client.id} value={client.id}>{client.company || client.contactName}</option>)}
              </select>
            </label>
          ) : null}
          <label className="field">Logo<input className="input" type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" onChange={(event) => void onUpload(event.target.files?.[0], 'logo')} /></label>
          <label className="field">Cover image<input className="input" type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" onChange={(event) => void onUpload(event.target.files?.[0], 'cover')} /></label>
          <DesignFields proposal={proposal} onPatch={onPatch} onResetDesign={onResetDesign} />
        </>
      ) : null}

      {['summary', 'objectives', 'solution', 'scope', 'about', 'next', 'custom'].includes(section.type) ? (
        <RichEditor
          label="Content"
          value={section.content}
          onChange={(content) => onPatch((draft) => {
            const target = draft.sections.find((item) => item.id === section.id)
            if (target) target.content = content
          })}
        />
      ) : null}

      {section.type === 'pricing' ? <PricingFields proposal={proposal} currency={moneyCode} onPatch={onPatch} /> : null}
      {section.type === 'timeline' ? <TimelineFields proposal={proposal} onPatch={onPatch} /> : null}
      {section.type === 'payments' ? <PaymentFields proposal={proposal} onPatch={onPatch} /> : null}
      {section.type === 'deliverables' ? <DeliverableFields proposal={proposal} onPatch={onPatch} /> : null}
      {section.type === 'terms' ? <TermsFields proposal={proposal} onPatch={onPatch} /> : null}
      {section.type === 'acceptance' ? (
        <>
          <label className="field"><span><input type="checkbox" checked={proposal.acceptance.enabled} onChange={(event) => onPatch((draft) => { draft.acceptance.enabled = event.target.checked })} /> Include acceptance section</span></label>
          <label className="field">Note<textarea className="textarea" value={proposal.acceptance.note} onChange={(event) => onPatch((draft) => { draft.acceptance.note = event.target.value })} /></label>
          <label className="field"><span><input type="checkbox" checked={proposal.acceptance.includeSenderSignature} onChange={(event) => onPatch((draft) => { draft.acceptance.includeSenderSignature = event.target.checked })} /> Include sender signature</span></label>
        </>
      ) : null}
    </div>
  )
}

function PartyFields({ title, value, onChange }: { title: string; value: Proposal['sender']; onChange: (party: Proposal['sender']) => void }) {
  const fields: Array<[keyof Proposal['sender'], string]> = [
    ['company', 'Company'],
    ['contactName', 'Contact name'],
    ['jobTitle', 'Job title'],
    ['email', 'Email'],
    ['phone', 'Phone'],
    ['website', 'Website'],
    ['address', 'Address'],
  ]
  return (
    <div style={{ display: 'grid', gap: 8 }}>
      <strong>{title}</strong>
      {fields.map(([field, label]) => (
        <label key={field} className="field">{label}
          <input className="input" value={value[field]} onChange={(event) => onChange({ ...value, [field]: event.target.value })} />
        </label>
      ))}
    </div>
  )
}

function DesignFields({ proposal, onPatch, onResetDesign }: { proposal: Proposal; onPatch: (updater: (draft: Proposal) => void) => void; onResetDesign: () => void }) {
  const design = proposal.design
  return (
    <div style={{ display: 'grid', gap: 8 }}>
      <strong>Document design</strong>
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        {DESIGN_PRESETS.map((preset) => (
          <button key={preset.id} className="btn btn-secondary btn-small" type="button" onClick={() => onPatch((draft) => { draft.design = { ...draft.design, ...preset.patch } })}>{preset.name}</button>
        ))}
      </div>
      <label className="field">Primary color<input className="input" type="color" value={design.primaryColor} onChange={(event) => onPatch((draft) => { draft.design.primaryColor = event.target.value })} /></label>
      <label className="field">Secondary color<input className="input" type="color" value={design.secondaryColor} onChange={(event) => onPatch((draft) => { draft.design.secondaryColor = event.target.value })} /></label>
      <label className="field">Background<input className="input" type="color" value={design.backgroundColor} onChange={(event) => onPatch((draft) => { draft.design.backgroundColor = event.target.value })} /></label>
      <label className="field">Heading font
        <select className="select" value={design.headingFont} onChange={(event) => onPatch((draft) => { draft.design.headingFont = event.target.value })}>
          {FONT_OPTIONS.map((font) => <option key={font.id}>{font.id}</option>)}
        </select>
      </label>
      <label className="field">Body font
        <select className="select" value={design.bodyFont} onChange={(event) => onPatch((draft) => { draft.design.bodyFont = event.target.value })}>
          {FONT_OPTIONS.map((font) => <option key={font.id}>{font.id}</option>)}
        </select>
      </label>
      <label className="field">Heading size<input className="input" type="number" value={design.headingSize} onChange={(event) => onPatch((draft) => { draft.design.headingSize = Number(event.target.value) || 28 })} /></label>
      <label className="field">Body size<input className="input" type="number" value={design.bodySize} onChange={(event) => onPatch((draft) => { draft.design.bodySize = Number(event.target.value) || 11 })} /></label>
      <label className="field">Section spacing<input className="input" type="number" value={design.sectionSpacing} onChange={(event) => onPatch((draft) => { draft.design.sectionSpacing = Number(event.target.value) || 16 })} /></label>
      <label className="field">Margins (mm)<input className="input" type="number" value={design.marginMm} onChange={(event) => onPatch((draft) => { draft.design.marginMm = Number(event.target.value) || 16 })} /></label>
      <label className="field">Page size
        <select className="select" value={proposal.pageSize} onChange={(event) => onPatch((draft) => { draft.pageSize = event.target.value as Proposal['pageSize'] })}>
          <option value="a4">A4</option>
          <option value="letter">US Letter</option>
        </select>
      </label>
      <label className="field">Currency
        <select className="select" value={proposal.currency} onChange={(event) => onPatch((draft) => { draft.currency = event.target.value as Proposal['currency'] })}>
          {CURRENCIES.map((code) => <option key={code}>{code}</option>)}
        </select>
      </label>
      <label className="field">Cover layout
        <select className="select" value={design.coverLayout} onChange={(event) => onPatch((draft) => { draft.design.coverLayout = event.target.value as Proposal['design']['coverLayout'] })}>
          <option value="classic">Classic</option>
          <option value="split">Split</option>
          <option value="band">Band</option>
          <option value="editorial">Editorial</option>
          <option value="centered">Centered</option>
          <option value="frame">Frame</option>
        </select>
      </label>
      <label className="field">Header<input className="input" value={design.headerText} onChange={(event) => onPatch((draft) => { draft.design.headerText = event.target.value })} /></label>
      <label className="field">Footer<input className="input" value={design.footerText} onChange={(event) => onPatch((draft) => { draft.design.footerText = event.target.value })} /></label>
      <label className="field"><span><input type="checkbox" checked={design.showPageNumbers} onChange={(event) => onPatch((draft) => { draft.design.showPageNumbers = event.target.checked })} /> Page numbers</span></label>
      <label className="field">Table appearance
        <select className="select" value={design.tableAppearance} onChange={(event) => onPatch((draft) => { draft.design.tableAppearance = event.target.value as Proposal['design']['tableAppearance'] })}>
          <option value="lined">Lined</option>
          <option value="striped">Striped</option>
          <option value="minimal">Minimal</option>
        </select>
      </label>
      <button className="btn btn-secondary" type="button" onClick={onResetDesign}>Reset to template defaults</button>
    </div>
  )
}

function PricingFields({ proposal, currency, onPatch }: { proposal: Proposal; currency: Proposal['currency']; onPatch: (updater: (draft: Proposal) => void) => void }) {
  return (
    <div style={{ display: 'grid', gap: 8 }}>
      <label className="field">Pricing mode
        <select className="select" value={proposal.pricing.mode} onChange={(event) => onPatch((draft) => { draft.pricing.mode = event.target.value as 'items' | 'packages' })}>
          <option value="items">Line items</option>
          <option value="packages">Packages</option>
        </select>
      </label>
      {proposal.pricing.mode === 'items' ? proposal.pricing.items.map((item, index) => (
        <div key={item.id} className="surface" style={{ padding: 8, boxShadow: 'none', display: 'grid', gap: 6 }}>
          <input className="input" value={item.name} aria-label="Item name" onChange={(event) => onPatch((draft) => { draft.pricing.items[index].name = event.target.value })} />
          <input className="input" value={item.description} aria-label="Item description" onChange={(event) => onPatch((draft) => { draft.pricing.items[index].description = event.target.value })} />
          <input className="input" type="number" value={item.quantity} aria-label="Quantity" onChange={(event) => onPatch((draft) => { draft.pricing.items[index].quantity = Number(event.target.value) })} />
          <input className="input" value={formatMajorInput(item.unitPriceMinor, currency)} aria-label="Unit price" onChange={(event) => {
            const minor = parseMajorInput(event.target.value, currency)
            if (minor === null) return
            onPatch((draft) => { draft.pricing.items[index].unitPriceMinor = minor })
          }} />
          <select className="select" value={item.discountType} onChange={(event) => onPatch((draft) => { draft.pricing.items[index].discountType = event.target.value as typeof item.discountType })}>
            <option value="none">No discount</option>
            <option value="percent">Percent discount</option>
            <option value="fixed">Fixed discount</option>
          </select>
          <input className="input" type="number" value={item.discountValue} aria-label="Discount value" onChange={(event) => onPatch((draft) => { draft.pricing.items[index].discountValue = Number(event.target.value) })} />
          <input className="input" type="number" value={item.taxRate} aria-label="Tax rate" onChange={(event) => onPatch((draft) => { draft.pricing.items[index].taxRate = Number(event.target.value) })} />
          <select className="select" value={item.frequency} onChange={(event) => onPatch((draft) => { draft.pricing.items[index].frequency = event.target.value as typeof item.frequency })}>
            <option value="one-time">One-time</option>
            <option value="monthly">Monthly</option>
            <option value="quarterly">Quarterly</option>
            <option value="annually">Annually</option>
          </select>
          <label><input type="checkbox" checked={item.optional} onChange={(event) => onPatch((draft) => { draft.pricing.items[index].optional = event.target.checked })} /> Optional</label>
          <button className="btn btn-ghost btn-small" type="button" onClick={() => onPatch((draft) => { draft.pricing.items.splice(index, 1) })}>Remove item</button>
        </div>
      )) : proposal.pricing.packages.map((pkg, index) => (
        <div key={pkg.id} className="surface" style={{ padding: 8, boxShadow: 'none', display: 'grid', gap: 6 }}>
          <input className="input" value={pkg.name} onChange={(event) => onPatch((draft) => { draft.pricing.packages[index].name = event.target.value })} />
          <input className="input" value={pkg.description} onChange={(event) => onPatch((draft) => { draft.pricing.packages[index].description = event.target.value })} />
          <input className="input" value={formatMajorInput(pkg.priceMinor, currency)} onChange={(event) => {
            const minor = parseMajorInput(event.target.value, currency)
            if (minor === null) return
            onPatch((draft) => { draft.pricing.packages[index].priceMinor = minor })
          }} />
          <textarea className="textarea" value={pkg.features.join('\n')} onChange={(event) => onPatch((draft) => { draft.pricing.packages[index].features = event.target.value.split('\n') })} />
          <label><input type="checkbox" checked={pkg.recommended} onChange={(event) => onPatch((draft) => {
            draft.pricing.packages.forEach((item, itemIndex) => { item.recommended = itemIndex === index ? event.target.checked : false })
            if (event.target.checked) draft.pricing.selectedPackageId = pkg.id
          })} /> Recommended</label>
        </div>
      ))}
      <button className="btn btn-secondary" type="button" onClick={() => onPatch((draft) => {
        if (draft.pricing.mode === 'items') {
          draft.pricing.items.push({ id: createId('item'), name: 'New item', description: '', quantity: 1, unitPriceMinor: 0, discountType: 'none', discountValue: 0, taxRate: 0, frequency: 'one-time', optional: false, unitLabel: 'item' })
        } else {
          draft.pricing.packages.push({ id: createId('pkg'), name: 'New package', description: '', features: [], priceMinor: 0, recommended: false })
        }
      })}>Add {proposal.pricing.mode === 'items' ? 'line item' : 'package'}</button>
      <label className="field">Pricing notes<textarea className="textarea" value={proposal.pricing.notes} onChange={(event) => onPatch((draft) => { draft.pricing.notes = event.target.value })} /></label>
    </div>
  )
}

function TimelineFields({ proposal, onPatch }: { proposal: Proposal; onPatch: (updater: (draft: Proposal) => void) => void }) {
  return (
    <div style={{ display: 'grid', gap: 8 }}>
      <label className="field">Display
        <select className="select" value={proposal.timeline.format} onChange={(event) => onPatch((draft) => { draft.timeline.format = event.target.value as Proposal['timeline']['format'] })}>
          <option value="vertical">Vertical timeline</option>
          <option value="table">Milestone table</option>
          <option value="roadmap">Horizontal roadmap</option>
        </select>
      </label>
      {proposal.timeline.milestones.map((item, index) => (
        <div key={item.id} className="surface" style={{ padding: 8, boxShadow: 'none', display: 'grid', gap: 6 }}>
          <input className="input" value={item.name} onChange={(event) => onPatch((draft) => { draft.timeline.milestones[index].name = event.target.value })} />
          <textarea className="textarea" value={item.description} onChange={(event) => onPatch((draft) => { draft.timeline.milestones[index].description = event.target.value })} />
          <input className="input" type="date" value={item.startDate} onChange={(event) => onPatch((draft) => { draft.timeline.milestones[index].startDate = event.target.value })} />
          <input className="input" type="date" value={item.endDate} onChange={(event) => onPatch((draft) => { draft.timeline.milestones[index].endDate = event.target.value })} />
          <input className="input" value={item.duration} placeholder="Duration" onChange={(event) => onPatch((draft) => { draft.timeline.milestones[index].duration = event.target.value })} />
          <input className="input" value={item.deliverables} placeholder="Deliverables" onChange={(event) => onPatch((draft) => { draft.timeline.milestones[index].deliverables = event.target.value })} />
          <div style={{ display: 'flex', gap: 6 }}>
            <button className="btn btn-secondary btn-small" type="button" onClick={() => onPatch((draft) => {
              if (index === 0) return
              const copy = draft.timeline.milestones
              ;[copy[index - 1], copy[index]] = [copy[index], copy[index - 1]]
            })}>Up</button>
            <button className="btn btn-secondary btn-small" type="button" onClick={() => onPatch((draft) => {
              if (index === draft.timeline.milestones.length - 1) return
              const copy = draft.timeline.milestones
              ;[copy[index + 1], copy[index]] = [copy[index], copy[index + 1]]
            })}>Down</button>
            <button className="btn btn-ghost btn-small" type="button" onClick={() => onPatch((draft) => { draft.timeline.milestones.splice(index, 1) })}>Remove</button>
          </div>
        </div>
      ))}
      <button className="btn btn-secondary" type="button" onClick={() => onPatch((draft) => { draft.timeline.milestones.push({ id: createId('ms'), name: 'New milestone', description: '', startDate: '', endDate: '', duration: '', deliverables: '' }) })}>Add milestone</button>
    </div>
  )
}

function PaymentFields({ proposal, onPatch }: { proposal: Proposal; onPatch: (updater: (draft: Proposal) => void) => void }) {
  const validation = validatePayments(proposal.payments, calculatePricing(proposal.pricing).proposalValueMinor)
  return (
    <div style={{ display: 'grid', gap: 8 }}>
      {validation.message ? <p role="alert">{validation.message}</p> : <p className="muted">Percentage schedule totals {validation.percentTotal}%.</p>}
      {proposal.payments.items.map((item, index) => (
        <div key={item.id} className="surface" style={{ padding: 8, boxShadow: 'none', display: 'grid', gap: 6 }}>
          <input className="input" value={item.label} onChange={(event) => onPatch((draft) => { draft.payments.items[index].label = event.target.value })} />
          <select className="select" value={item.amountType} onChange={(event) => onPatch((draft) => { draft.payments.items[index].amountType = event.target.value as 'percent' | 'fixed' })}>
            <option value="percent">Percentage</option>
            <option value="fixed">Fixed amount</option>
          </select>
          {item.amountType === 'percent' ? (
            <input className="input" type="number" value={item.percent} onChange={(event) => onPatch((draft) => { draft.payments.items[index].percent = Number(event.target.value) })} />
          ) : (
            <input className="input" value={formatMajorInput(item.amountMinor, proposal.currency)} onChange={(event) => {
              const minor = parseMajorInput(event.target.value, proposal.currency)
              if (minor === null) return
              onPatch((draft) => { draft.payments.items[index].amountMinor = minor })
            }} />
          )}
          <input className="input" value={item.due} onChange={(event) => onPatch((draft) => { draft.payments.items[index].due = event.target.value })} />
          <button className="btn btn-ghost btn-small" type="button" onClick={() => onPatch((draft) => { draft.payments.items.splice(index, 1) })}>Remove</button>
        </div>
      ))}
      <button className="btn btn-secondary" type="button" onClick={() => onPatch((draft) => { draft.payments.items.push({ id: createId('pay'), label: 'Payment', kind: 'milestone', amountType: 'percent', percent: 0, amountMinor: 0, due: '', frequency: 'one-time' }) })}>Add payment</button>
    </div>
  )
}

function DeliverableFields({ proposal, onPatch }: { proposal: Proposal; onPatch: (updater: (draft: Proposal) => void) => void }) {
  return (
    <div style={{ display: 'grid', gap: 8 }}>
      {proposal.deliverables.map((item, index) => (
        <div key={item.id} className="surface" style={{ padding: 8, boxShadow: 'none', display: 'grid', gap: 6 }}>
          <input className="input" value={item.title} onChange={(event) => onPatch((draft) => { draft.deliverables[index].title = event.target.value })} />
          <textarea className="textarea" value={item.description} onChange={(event) => onPatch((draft) => { draft.deliverables[index].description = event.target.value })} />
          <input className="input" value={item.completionDate} placeholder="Completion" onChange={(event) => onPatch((draft) => { draft.deliverables[index].completionDate = event.target.value })} />
          <input className="input" value={item.quantity} placeholder="Quantity" onChange={(event) => onPatch((draft) => { draft.deliverables[index].quantity = event.target.value })} />
          <input className="input" value={item.revisions} placeholder="Revisions" onChange={(event) => onPatch((draft) => { draft.deliverables[index].revisions = event.target.value })} />
          <input className="input" value={item.acceptanceCriteria} placeholder="Acceptance criteria" onChange={(event) => onPatch((draft) => { draft.deliverables[index].acceptanceCriteria = event.target.value })} />
          <button className="btn btn-ghost btn-small" type="button" onClick={() => onPatch((draft) => { draft.deliverables.splice(index, 1) })}>Remove</button>
        </div>
      ))}
      <button className="btn btn-secondary" type="button" onClick={() => onPatch((draft) => { draft.deliverables.push({ id: createId('del'), title: 'New deliverable', description: '', completionDate: '', quantity: '1', revisions: '', acceptanceCriteria: '' }) })}>Add deliverable</button>
      <ScopeToggles proposal={proposal} onPatch={onPatch} />
    </div>
  )
}

function ScopeToggles({ proposal, onPatch }: { proposal: Proposal; onPatch: (updater: (draft: Proposal) => void) => void }) {
  return (
    <div style={{ display: 'grid', gap: 6 }}>
      <strong>Scope extras</strong>
      {([
        ['showOutOfScope', 'Out of scope'],
        ['showClientResponsibilities', 'Client responsibilities'],
        ['showAssumptions', 'Assumptions'],
        ['showDependencies', 'Dependencies'],
        ['showRevisionPolicy', 'Revision policy'],
      ] as const).map(([key, label]) => (
        <label key={key}><input type="checkbox" checked={proposal.scope[key]} onChange={(event) => onPatch((draft) => { draft.scope[key] = event.target.checked })} /> {label}</label>
      ))}
    </div>
  )
}

function TermsFields({ proposal, onPatch }: { proposal: Proposal; onPatch: (updater: (draft: Proposal) => void) => void }) {
  return (
    <div style={{ display: 'grid', gap: 8 }}>
      <p className="muted">Sample wording is included as a starting point and is not legal advice.</p>
      <RichEditor label="Payment terms" value={proposal.terms.paymentTerms} onChange={(doc) => onPatch((draft) => { draft.terms.paymentTerms = doc })} />
      <RichEditor label="Cancellation" value={proposal.terms.cancellation} onChange={(doc) => onPatch((draft) => { draft.terms.cancellation = doc })} />
      <RichEditor label="Confidentiality" value={proposal.terms.confidentiality} onChange={(doc) => onPatch((draft) => { draft.terms.confidentiality = doc })} />
      <RichEditor label="Intellectual property" value={proposal.terms.intellectualProperty} onChange={(doc) => onPatch((draft) => { draft.terms.intellectualProperty = doc })} />
      <RichEditor label="Revision limits" value={proposal.terms.revisionLimits} onChange={(doc) => onPatch((draft) => { draft.terms.revisionLimits = doc })} />
      <RichEditor label="General conditions" value={proposal.terms.general} onChange={(doc) => onPatch((draft) => { draft.terms.general = doc })} />
    </div>
  )
}
