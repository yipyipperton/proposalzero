import type {
  AcceptanceState,
  AppSettings,
  BusinessProfile,
  DesignSettings,
  PartyProfile,
  PaymentSchedule,
  PricingState,
  Proposal,
  ScopeExtras,
  Section,
  SectionType,
  TemplateId,
  TermsState,
  TimelineState,
} from '../types/proposal'
import { SCHEMA_VERSION } from '../types/proposal'
import { createId, nowIso, todayIsoDate } from '../lib/ids'
import { bullets, docFromParagraphs, emptyDoc, paragraph } from '../lib/richtext'
import { templateById } from './templates'

export const GITHUB_URL = 'https://github.com/yipyipperton/proposalzero'

export const FONT_OPTIONS = [
  { id: 'Manrope', label: 'Manrope' },
  { id: 'Source Serif 4', label: 'Source Serif 4' },
  { id: 'IBM Plex Sans', label: 'IBM Plex Sans' },
  { id: 'Libre Baskerville', label: 'Libre Baskerville' },
  { id: 'Space Grotesk', label: 'Space Grotesk' },
  { id: 'DM Sans', label: 'DM Sans' },
  { id: 'Fraunces', label: 'Fraunces' },
  { id: 'Outfit', label: 'Outfit' },
] as const

export const DESIGN_PRESETS: Array<{ id: string; name: string; patch: Partial<DesignSettings> }> = [
  {
    id: 'ink',
    name: 'Ink',
    patch: { primaryColor: '#18181B', secondaryColor: '#3F3F46', backgroundColor: '#FFFFFF', textColor: '#18181B' },
  },
  {
    id: 'indigo',
    name: 'Indigo',
    patch: { primaryColor: '#4F46E5', secondaryColor: '#312E81', backgroundColor: '#FFFFFF', textColor: '#18181B' },
  },
  {
    id: 'forest',
    name: 'Forest',
    patch: { primaryColor: '#166534', secondaryColor: '#14532D', backgroundColor: '#FFFFFF', textColor: '#1C1917' },
  },
  {
    id: 'clay',
    name: 'Clay',
    patch: { primaryColor: '#9A3412', secondaryColor: '#7C2D12', backgroundColor: '#FFFBEB', textColor: '#1C1917' },
  },
  {
    id: 'slate',
    name: 'Slate',
    patch: { primaryColor: '#0F172A', secondaryColor: '#334155', backgroundColor: '#F8FAFC', textColor: '#0F172A' },
  },
]

export function emptyParty(): PartyProfile {
  return {
    company: '',
    contactName: '',
    jobTitle: '',
    email: '',
    phone: '',
    website: '',
    address: '',
  }
}

export function defaultBusiness(): BusinessProfile {
  return {
    ...emptyParty(),
    logoAssetId: null,
    primaryColor: '#4F46E5',
    secondaryColor: '#18181B',
    defaultCurrency: 'USD',
    defaultPaymentTerms: 'Net 14',
  }
}

export function defaultSettings(): AppSettings {
  return {
    theme: 'system',
    defaultCurrency: 'USD',
    defaultPageSize: 'a4',
    business: defaultBusiness(),
  }
}

export function defaultDesign(templateId: TemplateId): DesignSettings {
  return { ...templateById(templateId).design }
}

const SECTION_TITLES: Record<SectionType, string> = {
  cover: 'Cover page',
  summary: 'Executive summary',
  objectives: 'Client objectives',
  solution: 'Proposed solution',
  scope: 'Scope of work',
  deliverables: 'Deliverables',
  timeline: 'Project timeline',
  pricing: 'Investment and pricing',
  payments: 'Payment schedule',
  terms: 'Terms and conditions',
  about: 'About us',
  next: 'Next steps',
  acceptance: 'Acceptance',
  custom: 'Custom section',
}

export function defaultSectionContent(type: SectionType) {
  if (type === 'summary') {
    return docFromParagraphs([
      'This proposal outlines the work, timeline, and investment for the engagement. Edit this summary so it reflects the client’s situation and the outcome you will deliver.',
    ])
  }
  if (type === 'objectives') {
    return { blocks: [bullets(['Clarify the primary business objective.', 'Define the success criteria for this project.', 'Note any constraints the work must respect.'])] }
  }
  if (type === 'solution') {
    return docFromParagraphs([
      'Describe the approach, why it fits this client, and how the work will be delivered.',
    ])
  }
  if (type === 'scope') {
    return { blocks: [bullets(['Discovery and planning', 'Design and production', 'Review and handoff'])] }
  }
  if (type === 'about') {
    return docFromParagraphs(['Introduce the business, relevant experience, and the people who will do the work.'])
  }
  if (type === 'next') {
    return {
      blocks: [
        bullets([
          'Review this proposal and share any questions.',
          'Confirm the preferred package or scope.',
          'Sign the acceptance section to begin.',
        ]),
      ],
    }
  }
  if (type === 'custom') return emptyDoc()
  return { blocks: [paragraph('')] }
}

export function createSection(type: SectionType, title?: string): Section {
  return {
    id: createId('sec'),
    type,
    title: title ?? SECTION_TITLES[type],
    hidden: false,
    content: defaultSectionContent(type),
  }
}

export function defaultSections(): Section[] {
  return (
    [
      'cover',
      'summary',
      'objectives',
      'solution',
      'scope',
      'deliverables',
      'timeline',
      'pricing',
      'payments',
      'terms',
      'about',
      'next',
      'acceptance',
    ] as SectionType[]
  ).map((type) => createSection(type))
}

export function defaultPricing(): PricingState {
  return {
    mode: 'items',
    items: [
      {
        id: createId('item'),
        name: 'Project fee',
        description: 'Describe the core engagement.',
        quantity: 1,
        unitPriceMinor: 0,
        discountType: 'none',
        discountValue: 0,
        taxRate: 0,
        frequency: 'one-time',
        optional: false,
        unitLabel: 'project',
      },
    ],
    packages: [
      {
        id: createId('pkg'),
        name: 'Essential',
        description: 'A focused scope for a clear first release.',
        features: ['Core deliverables', 'One review cycle'],
        priceMinor: 250000,
        recommended: false,
      },
      {
        id: createId('pkg'),
        name: 'Professional',
        description: 'The recommended scope for most engagements.',
        features: ['Full deliverables', 'Two review cycles', 'Handoff session'],
        priceMinor: 500000,
        recommended: true,
      },
      {
        id: createId('pkg'),
        name: 'Enterprise',
        description: 'Expanded scope with additional support.',
        features: ['Extended deliverables', 'Priority scheduling', 'Post-launch support'],
        priceMinor: 950000,
        recommended: false,
      },
    ],
    selectedPackageId: null,
    notes: '',
    taxInclusive: false,
    showOptionalSeparately: true,
  }
}

export function defaultTimeline(): TimelineState {
  return {
    format: 'vertical',
    milestones: [
      {
        id: createId('ms'),
        name: 'Kickoff',
        description: 'Align on goals, stakeholders, and working rhythm.',
        startDate: '',
        endDate: '',
        duration: '1 week',
        deliverables: 'Kickoff notes and project plan',
      },
    ],
  }
}

export function defaultPayments(): PaymentSchedule {
  return {
    items: [
      {
        id: createId('pay'),
        label: 'Deposit upon approval',
        kind: 'deposit',
        amountType: 'percent',
        percent: 50,
        amountMinor: 0,
        due: 'Upon project approval',
        frequency: 'one-time',
      },
      {
        id: createId('pay'),
        label: 'Final payment',
        kind: 'final',
        amountType: 'percent',
        percent: 50,
        amountMinor: 0,
        due: 'Upon completion',
        frequency: 'one-time',
      },
    ],
    notes: '',
  }
}

export function defaultScope(): ScopeExtras {
  return {
    outOfScope: docFromParagraphs(['Work not listed in this proposal is out of scope and can be quoted separately.']),
    clientResponsibilities: docFromParagraphs(['Provide timely feedback, access, and source materials.']),
    assumptions: docFromParagraphs(['The schedule assumes feedback within five business days.']),
    dependencies: docFromParagraphs(['Start dates depend on signed acceptance and the deposit.']),
    revisionPolicy: docFromParagraphs(['Each deliverable includes the revision rounds listed in the deliverables section.']),
    showOutOfScope: true,
    showClientResponsibilities: true,
    showAssumptions: true,
    showDependencies: false,
    showRevisionPolicy: true,
  }
}

export function sampleTerms(): TermsState {
  return {
    paymentTerms: docFromParagraphs([
      'Invoices are due according to the payment schedule. Late amounts may pause work until the account is current.',
    ]),
    cancellation: docFromParagraphs([
      'Either party may cancel with written notice. Work completed up to the cancellation date remains payable.',
    ]),
    confidentiality: docFromParagraphs([
      'Both parties will keep non-public project information confidential and use it only for this engagement.',
    ]),
    intellectualProperty: docFromParagraphs([
      'Upon full payment, the client receives the agreed rights to final deliverables. Pre-existing tools and methods remain with the provider.',
    ]),
    revisionLimits: docFromParagraphs([
      'Revisions beyond the included rounds, or changes to approved direction, are billed at the agreed rate.',
    ]),
    validityDate: '',
    general: docFromParagraphs([
      'This proposal is valid until the date shown. Work begins after acceptance and receipt of the deposit.',
    ]),
    sampleNotice: true,
  }
}

export function defaultAcceptance(): AcceptanceState {
  return {
    enabled: true,
    clientName: '',
    companyName: '',
    includeSenderSignature: true,
    note: 'Signing below confirms acceptance of this proposal and its terms. This is a printable acceptance block, not an electronic signature service.',
  }
}

export function createBlankProposal(options?: {
  templateId?: TemplateId
  title?: string
  currency?: Proposal['currency']
  pageSize?: Proposal['pageSize']
  business?: BusinessProfile
}): Proposal {
  const templateId = options?.templateId ?? 'minimal'
  const stamp = nowIso()
  const business = options?.business
  const design = defaultDesign(templateId)
  if (business) {
    design.primaryColor = business.primaryColor || design.primaryColor
    design.secondaryColor = business.secondaryColor || design.secondaryColor
    design.logoAssetId = business.logoAssetId
  }
  return {
    schemaVersion: SCHEMA_VERSION,
    id: createId('prp'),
    title: options?.title ?? 'Untitled proposal',
    status: 'draft',
    templateId,
    createdAt: stamp,
    updatedAt: stamp,
    currency: options?.currency ?? business?.defaultCurrency ?? 'USD',
    pageSize: options?.pageSize ?? 'a4',
    sender: business
      ? {
          company: business.company,
          contactName: business.contactName,
          jobTitle: business.jobTitle,
          email: business.email,
          phone: business.phone,
          website: business.website,
          address: business.address,
        }
      : emptyParty(),
    client: emptyParty(),
    design,
    sections: defaultSections(),
    pricing: defaultPricing(),
    timeline: defaultTimeline(),
    payments: defaultPayments(),
    deliverables: [
      {
        id: createId('del'),
        title: 'Primary deliverable',
        description: 'Describe what the client will receive.',
        completionDate: '',
        quantity: '1',
        revisions: '2 rounds',
        acceptanceCriteria: 'Approved in writing by the client contact.',
      },
    ],
    scope: defaultScope(),
    terms: sampleTerms(),
    acceptance: defaultAcceptance(),
    coverSubtitle: 'A proposal prepared for your review',
    proposalDate: todayIsoDate(),
    validUntil: '',
  }
}

export function duplicateProposal(proposal: Proposal): Proposal {
  const stamp = nowIso()
  return {
    ...structuredClone(proposal),
    id: createId('prp'),
    title: `${proposal.title} copy`,
    status: 'draft',
    createdAt: stamp,
    updatedAt: stamp,
  }
}
