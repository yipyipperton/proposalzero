import { Document, Image, Link, Page, StyleSheet, Text, View } from '@react-pdf/renderer'
import type { Proposal, RichDoc, Section, Span } from '../../types/proposal'
import { formatMinor } from '../../lib/money'
import { calculatePricing, frequencyLabel, hasRecurring } from '../../lib/pricing'
import { validatePayments } from '../../lib/payments'
import { formatDisplayDate } from '../../lib/dates'
import { isSafeHref } from '../../lib/richtext'
import { pagePoints } from '../document/pageSize'
import { pdfFont } from './registerFonts'

function spans(items: Span[], color: string) {
  return items.map((span, index) => {
    const style = {
      fontWeight: span.bold ? 700 : 400,
      fontStyle: span.italic ? 'italic' : 'normal',
      textDecoration: span.underline ? 'underline' : 'none',
      color: span.href ? '#1d4ed8' : color,
    } as const
    if (span.href && isSafeHref(span.href)) {
      return (
        <Link key={index} src={span.href} style={style}>
          {span.text}
        </Link>
      )
    }
    return (
      <Text key={index} style={style}>
        {span.text}
      </Text>
    )
  })
}

function RichPdf({ doc, color, body }: { doc: RichDoc; color: string; body: string }) {
  return (
    <View>
      {doc.blocks.map((block) => {
        if (block.type === 'heading') {
          return (
            <Text key={block.id} style={{ fontSize: 12, marginBottom: 4, fontWeight: 700, color }}>
              {spans(block.spans, color)}
            </Text>
          )
        }
        if (block.type === 'paragraph') {
          return (
            <Text key={block.id} style={{ fontSize: 10, marginBottom: 6, fontFamily: body, color, textAlign: block.align }}>
              {spans(block.spans, color)}
            </Text>
          )
        }
        if (block.type === 'quote') {
          return (
            <Text key={block.id} style={{ fontSize: 10, marginBottom: 6, color: '#57534e', paddingLeft: 8 }}>
              {spans(block.spans, '#57534e')}
            </Text>
          )
        }
        if (block.type === 'list') {
          return (
            <View key={block.id} style={{ marginBottom: 6 }}>
              {block.items.map((item, index) => (
                <Text key={index} style={{ fontSize: 10, marginBottom: 2, color }}>
                  {block.ordered ? `${index + 1}. ` : '• '}
                  {spans(item, color)}
                </Text>
              ))}
            </View>
          )
        }
        if (block.type === 'divider') {
          return <View key={block.id} style={{ borderBottomWidth: 1, borderBottomColor: '#e4e4e7', marginVertical: 8 }} />
        }
        if (block.type === 'table') {
          return (
            <View key={block.id} style={{ marginBottom: 8 }}>
              {block.rows.map((row, rowIndex) => (
                <View key={rowIndex} style={{ flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: '#e4e4e7' }} wrap={false}>
                  {row.map((cell, cellIndex) => (
                    <Text key={cellIndex} style={{ flex: 1, fontSize: 9, padding: 3, color }}>
                      {cell}
                    </Text>
                  ))}
                </View>
              ))}
            </View>
          )
        }
        return null
      })}
    </View>
  )
}

export function ProposalPdf({
  proposal,
  images,
}: {
  proposal: Proposal
  images: Record<string, string>
}) {
  const size = pagePoints(proposal.pageSize)
  const design = proposal.design
  const heading = pdfFont(design.headingFont, 'Manrope')
  const body = pdfFont(design.bodyFont, 'Manrope')
  const margin = design.marginMm * 2.834
  const totals = calculatePricing(proposal.pricing)
  const payments = validatePayments(proposal.payments, totals.proposalValueMinor)
  const money = (minor: number) => formatMinor(minor, proposal.currency)
  const styles = StyleSheet.create({
    page: {
      paddingTop: margin,
      paddingBottom: margin + 16,
      paddingHorizontal: margin,
      fontFamily: body,
      fontSize: 10,
      color: design.textColor,
      backgroundColor: design.backgroundColor,
    },
    h: { fontFamily: heading, fontSize: 16, marginBottom: 8, color: design.textColor },
    kicker: { fontSize: 9, letterSpacing: 1.4, color: design.primaryColor, marginBottom: 6 },
    muted: { color: design.mutedColor, fontSize: 9 },
    footer: {
      position: 'absolute',
      left: margin,
      right: margin,
      bottom: 16,
      flexDirection: 'row',
      justifyContent: 'space-between',
      fontSize: 8,
      color: design.mutedColor,
    },
    header: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      fontSize: 8,
      color: design.mutedColor,
      marginBottom: 10,
    },
  })

  const visible = proposal.sections.filter((section) => !section.hidden)
  const cover = visible.find((section) => section.type === 'cover')
  const rest = visible.filter((section) => section.type !== 'cover')
  const logo = design.logoAssetId ? images[design.logoAssetId] : undefined
  const coverImage = design.coverImageAssetId ? images[design.coverImageAssetId] : undefined

  const renderSection = (section: Section) => {
    if (section.type === 'pricing') {
      if (proposal.pricing.mode === 'packages') {
        return (
          <View>
            {proposal.pricing.packages.map((pkg) => (
              <View key={pkg.id} wrap={false} style={{ marginBottom: 8, padding: 6, borderWidth: 1, borderColor: pkg.recommended ? design.primaryColor : '#e4e4e7' }}>
                <Text style={{ fontWeight: 700 }}>{pkg.name}{pkg.recommended ? ' · Recommended' : ''}</Text>
                <Text>{money(pkg.priceMinor)}</Text>
                <Text style={styles.muted}>{pkg.description}</Text>
                {pkg.features.map((feature) => (
                  <Text key={feature} style={{ fontSize: 9 }}>• {feature}</Text>
                ))}
              </View>
            ))}
            <Text style={{ marginTop: 6, fontWeight: 700 }}>Proposal value {money(totals.proposalValueMinor)}</Text>
          </View>
        )
      }
      const rows = proposal.pricing.items.filter((item) => !item.optional)
      const optional = proposal.pricing.items.filter((item) => item.optional)
      const lineMap = new Map(totals.lines.map((line) => [line.id, line]))
      const table = (items: typeof rows) => (
        <View>
          <View style={{ flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: '#d4d4d8' }} wrap={false}>
            <Text style={{ flex: 3, fontSize: 8, color: design.mutedColor }}>Item</Text>
            <Text style={{ flex: 1, fontSize: 8, color: design.mutedColor }}>Qty</Text>
            <Text style={{ flex: 1, fontSize: 8, color: design.mutedColor }}>Amount</Text>
          </View>
          {items.map((item) => (
            <View key={item.id} style={{ flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: '#e4e4e7', paddingVertical: 4 }} wrap={false}>
              <View style={{ flex: 3 }}>
                <Text style={{ fontWeight: 700 }}>{item.name}</Text>
                <Text style={styles.muted}>{item.description}</Text>
                <Text style={styles.muted}>{frequencyLabel(item.frequency)}</Text>
              </View>
              <Text style={{ flex: 1 }}>{item.quantity}</Text>
              <Text style={{ flex: 1 }}>{money(lineMap.get(item.id)?.totalMinor ?? 0)}</Text>
            </View>
          ))}
        </View>
      )
      return (
        <View>
          {table(rows)}
          <Text style={{ marginTop: 6 }}>One-time {money(totals.required.oneTimeMinor)}</Text>
          {hasRecurring(totals.required) && totals.required.monthlyMinor ? <Text>Monthly {money(totals.required.monthlyMinor)}</Text> : null}
          {totals.required.quarterlyMinor ? <Text>Quarterly {money(totals.required.quarterlyMinor)}</Text> : null}
          {totals.required.annuallyMinor ? <Text>Annually {money(totals.required.annuallyMinor)}</Text> : null}
          {proposal.pricing.showOptionalSeparately && optional.length ? (
            <View style={{ marginTop: 8 }}>
              <Text style={styles.kicker}>Optional</Text>
              {table(optional)}
              <Text style={styles.muted}>Optional items are not included in the proposal total.</Text>
            </View>
          ) : null}
        </View>
      )
    }
    if (section.type === 'timeline') {
      return (
        <View>
          {proposal.timeline.milestones.map((item) => (
            <View key={item.id} wrap={false} style={{ marginBottom: 8 }}>
              <Text style={{ fontWeight: 700 }}>{item.name}</Text>
              <Text style={styles.muted}>{item.duration}</Text>
              <Text>{item.description}</Text>
              {item.deliverables ? <Text style={styles.muted}>{item.deliverables}</Text> : null}
            </View>
          ))}
        </View>
      )
    }
    if (section.type === 'payments') {
      return (
        <View>
          {payments.resolved.map(({ item, amountMinor }) => (
            <View key={item.id} wrap={false} style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
              <Text style={{ flex: 2 }}>{item.label}</Text>
              <Text style={{ flex: 2 }}>{item.due}</Text>
              <Text>{money(amountMinor)}</Text>
            </View>
          ))}
          {payments.message ? <Text style={styles.muted}>{payments.message}</Text> : null}
        </View>
      )
    }
    if (section.type === 'deliverables') {
      return (
        <View>
          {proposal.deliverables.map((item) => (
            <View key={item.id} wrap={false} style={{ marginBottom: 8 }}>
              <Text style={{ fontWeight: 700 }}>{item.title}</Text>
              <Text>{item.description}</Text>
              <Text style={styles.muted}>{[item.quantity, item.completionDate, item.revisions].filter(Boolean).join(' · ')}</Text>
            </View>
          ))}
        </View>
      )
    }
    if (section.type === 'terms') {
      return (
        <View>
          {proposal.terms.sampleNotice ? (
            <Text style={styles.muted}>Sample wording only. This is not legal advice.</Text>
          ) : null}
          <Text style={{ fontWeight: 700, marginTop: 6 }}>Payment terms</Text>
          <RichPdf doc={proposal.terms.paymentTerms} color={design.textColor} body={body} />
          <Text style={{ fontWeight: 700 }}>Cancellation</Text>
          <RichPdf doc={proposal.terms.cancellation} color={design.textColor} body={body} />
          <Text style={{ fontWeight: 700 }}>Confidentiality</Text>
          <RichPdf doc={proposal.terms.confidentiality} color={design.textColor} body={body} />
          <Text style={{ fontWeight: 700 }}>Intellectual property</Text>
          <RichPdf doc={proposal.terms.intellectualProperty} color={design.textColor} body={body} />
          <Text style={{ fontWeight: 700 }}>Revision limits</Text>
          <RichPdf doc={proposal.terms.revisionLimits} color={design.textColor} body={body} />
          <Text style={{ fontWeight: 700 }}>General conditions</Text>
          <RichPdf doc={proposal.terms.general} color={design.textColor} body={body} />
        </View>
      )
    }
    if (section.type === 'acceptance') {
      return (
        <View>
          <Text>{proposal.acceptance.note}</Text>
          <View style={{ flexDirection: 'row', marginTop: 16 }}>
            <View style={{ flex: 1, marginRight: 12 }}>
              <Text style={styles.muted}>Client</Text>
              <Text>{proposal.acceptance.clientName || proposal.client.contactName}</Text>
              <Text>{proposal.acceptance.companyName || proposal.client.company}</Text>
              <View style={{ borderBottomWidth: 1, borderBottomColor: '#18181b', marginTop: 18 }} />
              <Text style={styles.muted}>Signature</Text>
              <View style={{ borderBottomWidth: 1, borderBottomColor: '#18181b', marginTop: 18 }} />
              <Text style={styles.muted}>Date</Text>
            </View>
            {proposal.acceptance.includeSenderSignature ? (
              <View style={{ flex: 1 }}>
                <Text style={styles.muted}>Provider</Text>
                <Text>{proposal.sender.contactName || proposal.sender.company}</Text>
                <View style={{ borderBottomWidth: 1, borderBottomColor: '#18181b', marginTop: 18 }} />
                <Text style={styles.muted}>Signature</Text>
                <View style={{ borderBottomWidth: 1, borderBottomColor: '#18181b', marginTop: 18 }} />
                <Text style={styles.muted}>Date</Text>
              </View>
            ) : null}
          </View>
        </View>
      )
    }
    if (section.type === 'scope') {
      return (
        <View>
          <RichPdf doc={section.content} color={design.textColor} body={body} />
          {proposal.scope.showOutOfScope ? <><Text style={{ fontWeight: 700 }}>Out of scope</Text><RichPdf doc={proposal.scope.outOfScope} color={design.textColor} body={body} /></> : null}
          {proposal.scope.showClientResponsibilities ? <><Text style={{ fontWeight: 700 }}>Client responsibilities</Text><RichPdf doc={proposal.scope.clientResponsibilities} color={design.textColor} body={body} /></> : null}
          {proposal.scope.showAssumptions ? <><Text style={{ fontWeight: 700 }}>Assumptions</Text><RichPdf doc={proposal.scope.assumptions} color={design.textColor} body={body} /></> : null}
          {proposal.scope.showDependencies ? <><Text style={{ fontWeight: 700 }}>Dependencies</Text><RichPdf doc={proposal.scope.dependencies} color={design.textColor} body={body} /></> : null}
          {proposal.scope.showRevisionPolicy ? <><Text style={{ fontWeight: 700 }}>Revision policy</Text><RichPdf doc={proposal.scope.revisionPolicy} color={design.textColor} body={body} /></> : null}
        </View>
      )
    }
    return <RichPdf doc={section.content} color={design.textColor} body={body} />
  }

  return (
    <Document title={proposal.title} author={proposal.sender.company || 'ProposalZero'}>
      {cover ? (
        <Page size={[size.width, size.height]} style={styles.page}>
          {logo ? <Image src={logo} style={{ height: 36, width: 120, objectFit: 'contain', marginBottom: 16 }} /> : <Text>{proposal.sender.company}</Text>}
          <Text style={styles.kicker}>PROPOSAL</Text>
          <Text style={{ fontFamily: heading, fontSize: 28, marginBottom: 8 }}>{proposal.title}</Text>
          <Text style={styles.muted}>{proposal.coverSubtitle}</Text>
          {coverImage ? <Image src={coverImage} style={{ marginTop: 16, height: 160, objectFit: 'cover' }} /> : null}
          <View style={{ marginTop: 28 }}>
            <Text>Prepared for {proposal.client.company || 'Client'}</Text>
            <Text style={styles.muted}>{formatDisplayDate(proposal.proposalDate)}</Text>
            <Text style={{ marginTop: 12 }}>Prepared by {proposal.sender.company || proposal.sender.contactName}</Text>
          </View>
          {design.showPageNumbers ? (
            <Text style={styles.footer} render={({ pageNumber, totalPages }) => `${pageNumber} / ${totalPages}`} />
          ) : null}
        </Page>
      ) : null}
      <Page size={[size.width, size.height]} style={styles.page} wrap>
        {design.showHeader ? (
          <View style={styles.header} fixed>
            <Text>{design.headerText || proposal.sender.company}</Text>
            <Text>{proposal.title}</Text>
          </View>
        ) : null}
        {rest.map((section) => (
          <View key={section.id} style={{ marginBottom: design.sectionSpacing }} wrap>
            <Text style={styles.h} minPresenceAhead={48}>{section.title}</Text>
            {renderSection(section)}
          </View>
        ))}
        <View style={styles.footer} fixed>
          <Text>{design.showFooter ? design.footerText || proposal.sender.website : ''}</Text>
          {design.showPageNumbers ? (
            <Text render={({ pageNumber, totalPages }) => `${pageNumber} / ${totalPages}`} />
          ) : (
            <Text />
          )}
        </View>
      </Page>
    </Document>
  )
}
