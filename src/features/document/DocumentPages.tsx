import { useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import type { Proposal, Section } from '../../types/proposal'
import { formatMinor } from '../../lib/money'
import { calculatePricing, frequencyLabel, hasRecurring } from '../../lib/pricing'
import { validatePayments } from '../../lib/payments'
import { formatDisplayDate } from '../../lib/dates'
import { useAppStore } from '../../store/appStore'
import { pagePixels } from './pageSize'
import { RichView } from './RichView'

interface FlowBlock {
  id: string
  sectionId: string
  node: ReactNode
}

function useAsset(id: string | null) {
  const ensure = useAppStore((state) => state.ensureAssetUrl)
  const cached = useAppStore((state) => (id ? state.assetUrls[id] : undefined))
  const [url, setUrl] = useState(cached ?? '')
  useLayoutEffect(() => {
    if (!id) {
      setUrl('')
      return
    }
    let active = true
    void ensure(id).then((value) => {
      if (active) setUrl(value ?? '')
    })
    return () => {
      active = false
    }
  }, [id, ensure])
  return url
}

function docStyle(proposal: Proposal): CSSProperties {
  const design = proposal.design
  return {
    ['--doc-primary' as string]: design.primaryColor,
    ['--doc-secondary' as string]: design.secondaryColor,
    ['--doc-bg' as string]: design.backgroundColor,
    ['--doc-text' as string]: design.textColor,
    ['--doc-muted' as string]: design.mutedColor,
    ['--doc-heading' as string]: `"${design.headingFont}", serif`,
    ['--doc-body' as string]: `"${design.bodyFont}", sans-serif`,
    ['--doc-heading-size' as string]: `${design.headingSize}px`,
    ['--doc-body-size' as string]: `${design.bodySize}px`,
    ['--doc-margin' as string]: `${Math.round(design.marginMm * 3.78)}px`,
  }
}

function Cover({ proposal }: { proposal: Proposal }) {
  const logo = useAsset(proposal.design.logoAssetId)
  const cover = useAsset(proposal.design.coverImageAssetId)
  const layout = proposal.design.coverLayout
  const meta = (
    <div className="doc-muted">
      <div>{proposal.client.company || 'Client company'}</div>
      <div>{formatDisplayDate(proposal.proposalDate)}</div>
      {proposal.validUntil ? <div>Valid until {formatDisplayDate(proposal.validUntil)}</div> : null}
    </div>
  )
  const brand = (
    <div style={{ display: 'flex', justifyContent: proposal.design.logoPlacement === 'center' ? 'center' : proposal.design.logoPlacement === 'right' ? 'flex-end' : 'flex-start' }}>
      {logo ? <img className="doc-logo" src={logo} alt="" /> : <strong>{proposal.sender.company || 'Your business'}</strong>}
    </div>
  )

  if (layout === 'band') {
    return (
      <div className="doc-cover">
        <div className="doc-cover-band">
          {brand}
          <div className="doc-kicker" style={{ color: 'white', marginTop: 18 }}>Proposal</div>
          <h1 className="doc-title" style={{ color: 'white' }}>{proposal.title}</h1>
          <p>{proposal.coverSubtitle}</p>
        </div>
        {cover ? <img className="doc-cover-image" src={cover} alt="" /> : null}
        {meta}
      </div>
    )
  }
  if (layout === 'split') {
    return (
      <div className="doc-cover doc-cover-split">
        <div>
          {brand}
          <div className="doc-kicker" style={{ marginTop: 28 }}>Proposal</div>
          <h1 className="doc-title">{proposal.title}</h1>
          <p className="doc-muted">{proposal.coverSubtitle}</p>
          {cover ? <img className="doc-cover-image" src={cover} alt="" /> : null}
        </div>
        <div className="doc-cover-panel">
          <div>Prepared for</div>
          <h2 className="doc-h" style={{ color: 'white' }}>{proposal.client.company || 'Client'}</h2>
          <p>{proposal.client.contactName}</p>
          <div style={{ marginTop: 24 }}>{meta}</div>
        </div>
      </div>
    )
  }
  if (layout === 'centered') {
    return (
      <div className="doc-cover doc-cover-centered">
        {brand}
        <div className="doc-kicker" style={{ marginTop: 36 }}>Proposal</div>
        <h1 className="doc-title">{proposal.title}</h1>
        <p className="doc-muted">{proposal.coverSubtitle}</p>
        <div style={{ marginTop: 28 }}>{meta}</div>
      </div>
    )
  }
  if (layout === 'frame') {
    return (
      <div className="doc-cover doc-cover-frame">
        {brand}
        <div className="doc-kicker" style={{ marginTop: 32 }}>Proposal</div>
        <h1 className="doc-title">{proposal.title}</h1>
        <p className="doc-muted">{proposal.coverSubtitle}</p>
        {cover ? <img className="doc-cover-image" src={cover} alt="" /> : null}
        <div style={{ marginTop: 'auto' }}>{meta}</div>
      </div>
    )
  }
  if (layout === 'editorial') {
    return (
      <div className="doc-cover doc-cover-editorial">
        {brand}
        <div className="doc-kicker" style={{ marginTop: 48 }}>A proposal</div>
        <h1 className="doc-title">{proposal.title}</h1>
        <p>{proposal.coverSubtitle}</p>
        {cover ? <img className="doc-cover-image" src={cover} alt="" /> : null}
        <div style={{ marginTop: 'auto' }}>{meta}</div>
      </div>
    )
  }
  return (
    <div className="doc-cover">
      {brand}
      <div className="doc-kicker" style={{ marginTop: 48 }}>Proposal</div>
      <h1 className="doc-title">{proposal.title}</h1>
      <p className="doc-muted">{proposal.coverSubtitle}</p>
      {cover ? <img className="doc-cover-image" src={cover} alt="" /> : null}
      <hr className="doc-rule" />
      {meta}
      <div className="doc-muted" style={{ marginTop: 18 }}>
        Prepared by {proposal.sender.company || proposal.sender.contactName || 'Your business'}
      </div>
    </div>
  )
}

function PricingBlock({ proposal }: { proposal: Proposal }) {
  const totals = calculatePricing(proposal.pricing)
  const money = (minor: number) => formatMinor(minor, proposal.currency)
  if (proposal.pricing.mode === 'packages') {
    return (
      <div>
        <div className="doc-packages">
          {proposal.pricing.packages.map((pkg) => (
            <div key={pkg.id} className={`doc-package ${pkg.recommended ? 'recommended' : ''}`}>
              <strong>{pkg.name}</strong>
              {pkg.recommended ? <div className="doc-kicker">Recommended</div> : null}
              <div>{money(pkg.priceMinor)}</div>
              <p className="doc-muted">{pkg.description}</p>
              <ul className="doc-list">
                {pkg.features.map((feature) => (
                  <li key={feature}>{feature}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="doc-total">
          <span>Proposal value</span>
          <span>{money(totals.proposalValueMinor)}</span>
        </div>
      </div>
    )
  }
  const required = proposal.pricing.items.filter((item) => !item.optional)
  const optional = proposal.pricing.items.filter((item) => item.optional)
  const lineMap = new Map(totals.lines.map((line) => [line.id, line]))
  const renderRows = (items: typeof required) => (
    <table className={`doc-table ${proposal.design.tableAppearance}`}>
      <thead>
        <tr>
          <th>Item</th>
          <th>Qty</th>
          <th>Rate</th>
          <th>Amount</th>
        </tr>
      </thead>
      <tbody>
        {items.map((item) => {
          const line = lineMap.get(item.id)
          return (
            <tr key={item.id}>
              <td>
                <strong>{item.name}</strong>
                <div className="doc-muted">{item.description}</div>
                <div className="doc-muted">{frequencyLabel(item.frequency)}</div>
              </td>
              <td>{item.quantity}</td>
              <td>{money(item.unitPriceMinor)}</td>
              <td>{money(line?.totalMinor ?? 0)}</td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
  return (
    <div>
      {renderRows(required)}
      <div className="doc-total"><span>One-time</span><span>{money(totals.required.oneTimeMinor)}</span></div>
      {hasRecurring(totals.required) ? (
        <>
          {totals.required.monthlyMinor ? <div className="doc-total"><span>Monthly</span><span>{money(totals.required.monthlyMinor)}</span></div> : null}
          {totals.required.quarterlyMinor ? <div className="doc-total"><span>Quarterly</span><span>{money(totals.required.quarterlyMinor)}</span></div> : null}
          {totals.required.annuallyMinor ? <div className="doc-total"><span>Annually</span><span>{money(totals.required.annuallyMinor)}</span></div> : null}
        </>
      ) : null}
      {proposal.pricing.showOptionalSeparately && optional.length ? (
        <div style={{ marginTop: 12 }}>
          <div className="doc-kicker">Optional</div>
          {renderRows(optional)}
          <div className="doc-note">Optional items are not included in the proposal total.</div>
        </div>
      ) : null}
      {proposal.pricing.notes ? <p className="doc-note">{proposal.pricing.notes}</p> : null}
    </div>
  )
}

function TimelineBlock({ proposal }: { proposal: Proposal }) {
  const milestones = proposal.timeline.milestones
  if (proposal.timeline.format === 'table') {
    return (
      <table className={`doc-table ${proposal.design.tableAppearance}`}>
        <thead>
          <tr><th>Milestone</th><th>Duration</th><th>Deliverables</th></tr>
        </thead>
        <tbody>
          {milestones.map((item) => (
            <tr key={item.id}>
              <td><strong>{item.name}</strong><div className="doc-muted">{item.description}</div></td>
              <td>{item.duration || [item.startDate, item.endDate].filter(Boolean).join(' – ')}</td>
              <td>{item.deliverables}</td>
            </tr>
          ))}
        </tbody>
      </table>
    )
  }
  if (proposal.timeline.format === 'roadmap') {
    return (
      <div className="doc-road">
        {milestones.map((item) => (
          <div key={item.id} className="doc-road-card">
            <strong>{item.name}</strong>
            <div className="doc-muted">{item.duration}</div>
            <p>{item.description}</p>
          </div>
        ))}
      </div>
    )
  }
  return (
    <div className="doc-timeline">
      {milestones.map((item) => (
        <div key={item.id} className="doc-timeline-item">
          <div className="doc-dot" />
          <div>
            <strong>{item.name}</strong>
            <div className="doc-muted">{item.duration}</div>
            <p className="doc-p">{item.description}</p>
            {item.deliverables ? <div className="doc-muted">{item.deliverables}</div> : null}
          </div>
        </div>
      ))}
    </div>
  )
}

function sectionBody(proposal: Proposal, section: Section): ReactNode {
  if (section.type === 'pricing') return <PricingBlock proposal={proposal} />
  if (section.type === 'timeline') return <TimelineBlock proposal={proposal} />
  if (section.type === 'payments') {
    const totals = calculatePricing(proposal.pricing)
    const validation = validatePayments(proposal.payments, totals.proposalValueMinor)
    return (
      <div>
        <table className={`doc-table ${proposal.design.tableAppearance}`}>
          <thead><tr><th>Payment</th><th>Due</th><th>Amount</th></tr></thead>
          <tbody>
            {validation.resolved.map(({ item, amountMinor }) => (
              <tr key={item.id}>
                <td>{item.label}{item.amountType === 'percent' ? ` (${item.percent}%)` : ''}</td>
                <td>{item.due}</td>
                <td>{formatMinor(amountMinor, proposal.currency)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {validation.message ? <p className="doc-note">{validation.message}</p> : null}
        {proposal.payments.notes ? <p className="doc-note">{proposal.payments.notes}</p> : null}
      </div>
    )
  }
  if (section.type === 'deliverables') {
    return (
      <div>
        {proposal.deliverables.map((item) => (
          <div key={item.id} style={{ marginBottom: proposal.design.sectionSpacing / 2 }}>
            <strong>{item.title}</strong>
            <p className="doc-p">{item.description}</p>
            <div className="doc-muted">
              {[item.quantity && `Qty ${item.quantity}`, item.completionDate, item.revisions && `Revisions: ${item.revisions}`]
                .filter(Boolean)
                .join(' · ')}
            </div>
            {item.acceptanceCriteria ? <div className="doc-muted">Acceptance: {item.acceptanceCriteria}</div> : null}
          </div>
        ))}
      </div>
    )
  }
  if (section.type === 'scope') {
    return (
      <div>
        <RichView doc={section.content} />
        {proposal.scope.showOutOfScope ? <><h4 className="doc-h" style={{ fontSize: 14 }}>Out of scope</h4><RichView doc={proposal.scope.outOfScope} /></> : null}
        {proposal.scope.showClientResponsibilities ? <><h4 className="doc-h" style={{ fontSize: 14 }}>Client responsibilities</h4><RichView doc={proposal.scope.clientResponsibilities} /></> : null}
        {proposal.scope.showAssumptions ? <><h4 className="doc-h" style={{ fontSize: 14 }}>Assumptions</h4><RichView doc={proposal.scope.assumptions} /></> : null}
        {proposal.scope.showDependencies ? <><h4 className="doc-h" style={{ fontSize: 14 }}>Dependencies</h4><RichView doc={proposal.scope.dependencies} /></> : null}
        {proposal.scope.showRevisionPolicy ? <><h4 className="doc-h" style={{ fontSize: 14 }}>Revision policy</h4><RichView doc={proposal.scope.revisionPolicy} /></> : null}
      </div>
    )
  }
  if (section.type === 'terms') {
    return (
      <div>
        {proposal.terms.sampleNotice ? (
          <p className="doc-note">Sample wording only. This is not legal advice. Replace it with terms reviewed for your situation.</p>
        ) : null}
        <h4 className="doc-h" style={{ fontSize: 14 }}>Payment terms</h4>
        <RichView doc={proposal.terms.paymentTerms} />
        <h4 className="doc-h" style={{ fontSize: 14 }}>Cancellation</h4>
        <RichView doc={proposal.terms.cancellation} />
        <h4 className="doc-h" style={{ fontSize: 14 }}>Confidentiality</h4>
        <RichView doc={proposal.terms.confidentiality} />
        <h4 className="doc-h" style={{ fontSize: 14 }}>Intellectual property</h4>
        <RichView doc={proposal.terms.intellectualProperty} />
        <h4 className="doc-h" style={{ fontSize: 14 }}>Revision limits</h4>
        <RichView doc={proposal.terms.revisionLimits} />
        {proposal.terms.validityDate || proposal.validUntil ? (
          <p className="doc-p">Valid until {formatDisplayDate(proposal.terms.validityDate || proposal.validUntil)}</p>
        ) : null}
        <h4 className="doc-h" style={{ fontSize: 14 }}>General conditions</h4>
        <RichView doc={proposal.terms.general} />
      </div>
    )
  }
  if (section.type === 'acceptance') {
    if (!proposal.acceptance.enabled) return <p className="doc-muted">Acceptance section is turned off.</p>
    return (
      <div>
        <p className="doc-p">{proposal.acceptance.note}</p>
        <div className="doc-sign">
          <div>
            <div className="doc-muted">Client</div>
            <div>{proposal.acceptance.clientName || proposal.client.contactName}</div>
            <div className="doc-muted">{proposal.acceptance.companyName || proposal.client.company}</div>
            <div className="doc-sign-line" />
            <div className="doc-muted">Signature</div>
            <div className="doc-sign-line" />
            <div className="doc-muted">Date</div>
          </div>
          {proposal.acceptance.includeSenderSignature ? (
            <div>
              <div className="doc-muted">Provider</div>
              <div>{proposal.sender.contactName || proposal.sender.company}</div>
              <div className="doc-sign-line" />
              <div className="doc-muted">Signature</div>
              <div className="doc-sign-line" />
              <div className="doc-muted">Date</div>
            </div>
          ) : null}
        </div>
      </div>
    )
  }
  return <RichView doc={section.content} />
}

function buildBlocks(proposal: Proposal): FlowBlock[] {
  const blocks: FlowBlock[] = []
  for (const section of proposal.sections) {
    if (section.hidden || section.type === 'cover') continue
    blocks.push({
      id: `${section.id}-title`,
      sectionId: section.id,
      node: <h2 className="doc-h">{section.title}</h2>,
    })
    blocks.push({
      id: `${section.id}-body`,
      sectionId: section.id,
      node: <div style={{ marginBottom: proposal.design.sectionSpacing }}>{sectionBody(proposal, section)}</div>,
    })
  }
  return blocks
}

function PageChrome({
  proposal,
  pageNumber,
  pageCount,
  children,
}: {
  proposal: Proposal
  pageNumber: number
  pageCount: number
  children: ReactNode
}) {
  const size = pagePixels(proposal.pageSize)
  return (
    <article className="doc-page" style={{ width: size.width, height: size.height, ...docStyle(proposal) }} data-page={pageNumber}>
      <div className="doc-inner">
        {proposal.design.showHeader && pageNumber > 1 ? (
          <div className="doc-header">
            <span>{proposal.design.headerText || proposal.sender.company}</span>
            <span>{proposal.title}</span>
          </div>
        ) : null}
        <div className="doc-body">{children}</div>
        {proposal.design.showFooter || proposal.design.showPageNumbers ? (
          <div className="doc-footer">
            <span>{proposal.design.showFooter ? proposal.design.footerText || proposal.sender.website : ''}</span>
            <span>{proposal.design.showPageNumbers ? `${pageNumber} / ${pageCount}` : ''}</span>
          </div>
        ) : null}
      </div>
    </article>
  )
}

export function DocumentPages({
  proposal,
  selectedSectionId,
  onSelectSection,
  coverOnly = false,
}: {
  proposal: Proposal
  selectedSectionId?: string | null
  onSelectSection?: (id: string) => void
  coverOnly?: boolean
}) {
  const size = pagePixels(proposal.pageSize)
  const blocks = useMemo(() => buildBlocks(proposal), [proposal])
  const measureRef = useRef<HTMLDivElement>(null)
  const [pages, setPages] = useState<FlowBlock[][]>([blocks])
  const coverSection = proposal.sections.find((section) => section.type === 'cover')

  useLayoutEffect(() => {
    if (coverOnly) return
    const root = measureRef.current
    if (!root) return
    const margin = Math.round(proposal.design.marginMm * 3.78)
    const available = size.height - margin * 2 - 52
    const heights = new Map<string, number>()
    root.querySelectorAll<HTMLElement>('[data-block]').forEach((node) => {
      heights.set(node.dataset.block ?? '', node.offsetHeight)
    })
    const next: FlowBlock[][] = []
    let current: FlowBlock[] = []
    let used = 0
    for (const block of blocks) {
      const height = heights.get(block.id) ?? 40
      if (current.length && used + height > available) {
        next.push(current)
        current = []
        used = 0
      }
      current.push(block)
      used += height
    }
    if (current.length) next.push(current)
    setPages(next.length ? next : [[]])
  }, [blocks, coverOnly, proposal.design.marginMm, size.height])

  const pageCount = coverOnly ? 1 : 1 + pages.length
  const margin = Math.round(proposal.design.marginMm * 3.78)

  return (
    <div>
      <div
        className={`doc-page ${selectedSectionId && coverSection?.id === selectedSectionId ? 'doc-selected' : ''}`}
        style={{ width: size.width, height: size.height, ...docStyle(proposal) }}
        onClick={() => coverSection && onSelectSection?.(coverSection.id)}
      >
        <div className="doc-inner">
          <Cover proposal={proposal} />
        </div>
      </div>
      {coverOnly
        ? null
        : pages.map((page, index) => (
            <PageChrome key={index} proposal={proposal} pageNumber={index + 2} pageCount={pageCount}>
              {page.map((block) => (
                <div
                  key={block.id}
                  className={selectedSectionId === block.sectionId ? 'doc-selected' : ''}
                  onClick={() => onSelectSection?.(block.sectionId)}
                >
                  {block.node}
                </div>
              ))}
            </PageChrome>
          ))}
      {coverOnly ? null : (
        <div
          ref={measureRef}
          aria-hidden="true"
          style={{
            position: 'absolute',
            left: -10000,
            top: 0,
            width: size.width - margin * 2,
            ...docStyle(proposal),
            fontFamily: `"${proposal.design.bodyFont}", sans-serif`,
            fontSize: proposal.design.bodySize,
          }}
        >
          {blocks.map((block) => (
            <div key={block.id} data-block={block.id}>
              {block.node}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export function CoverThumb({ proposal }: { proposal: Proposal }) {
  const size = pagePixels(proposal.pageSize)
  return (
    <div className="doc-page" style={{ width: size.width, height: size.height, ...docStyle(proposal) }}>
      <div className="doc-inner">
        <Cover proposal={proposal} />
      </div>
    </div>
  )
}
