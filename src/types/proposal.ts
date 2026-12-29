export const SCHEMA_VERSION = 1

export const PROPOSAL_STATUSES = ['draft', 'sent', 'accepted', 'declined', 'archived'] as const
export type ProposalStatus = (typeof PROPOSAL_STATUSES)[number]

export const PAGE_SIZES = ['a4', 'letter'] as const
export type PageSize = (typeof PAGE_SIZES)[number]

export const CURRENCIES = ['USD', 'CAD', 'GBP', 'EUR', 'AUD', 'AED', 'INR', 'SAR', 'SGD', 'JPY'] as const
export type CurrencyCode = (typeof CURRENCIES)[number]

export const BILLING_FREQUENCIES = ['one-time', 'monthly', 'quarterly', 'annually'] as const
export type BillingFrequency = (typeof BILLING_FREQUENCIES)[number]

export const DISCOUNT_TYPES = ['none', 'percent', 'fixed'] as const
export type DiscountType = (typeof DISCOUNT_TYPES)[number]

export const TIMELINE_FORMATS = ['vertical', 'table', 'roadmap'] as const
export type TimelineFormat = (typeof TIMELINE_FORMATS)[number]

export const SECTION_TYPES = [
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
  'custom',
] as const
export type SectionType = (typeof SECTION_TYPES)[number]

export const TEMPLATE_IDS = [
  'minimal',
  'studio',
  'enterprise',
  'executive',
  'digital',
  'builder',
  'modern',
  'editorial',
] as const
export type TemplateId = (typeof TEMPLATE_IDS)[number]

export const TEMPLATE_CATEGORIES = [
  'agency',
  'consulting',
  'technology',
  'construction',
  'freelance',
  'corporate',
  'creative',
] as const
export type TemplateCategory = (typeof TEMPLATE_CATEGORIES)[number]

export type Align = 'left' | 'center' | 'right'
export type CoverLayout = 'classic' | 'split' | 'band' | 'editorial' | 'centered' | 'frame'
export type LogoPlacement = 'left' | 'center' | 'right'
export type TableAppearance = 'lined' | 'striped' | 'minimal'
export type ThemePreference = 'light' | 'dark' | 'system'

export interface Span {
  text: string
  bold?: boolean
  italic?: boolean
  underline?: boolean
  href?: string
}

export type RichBlock =
  | { id: string; type: 'heading'; level: 1 | 2 | 3; align: Align; spans: Span[] }
  | { id: string; type: 'paragraph'; align: Align; spans: Span[] }
  | { id: string; type: 'quote'; spans: Span[] }
  | { id: string; type: 'list'; ordered: boolean; items: Span[][] }
  | { id: string; type: 'divider' }
  | { id: string; type: 'image'; assetId: string; alt: string; widthPct: number; align: Align }
  | { id: string; type: 'table'; header: boolean; rows: string[][] }

export interface RichDoc {
  blocks: RichBlock[]
}

export interface PartyProfile {
  company: string
  contactName: string
  jobTitle: string
  email: string
  phone: string
  website: string
  address: string
}

export interface BusinessProfile extends PartyProfile {
  logoAssetId: string | null
  primaryColor: string
  secondaryColor: string
  defaultCurrency: CurrencyCode
  defaultPaymentTerms: string
}

export interface ClientProfile extends PartyProfile {
  id: string
  updatedAt: string
}

export interface LineItem {
  id: string
  name: string
  description: string
  quantity: number
  unitPriceMinor: number
  discountType: DiscountType
  discountValue: number
  taxRate: number
  frequency: BillingFrequency
  optional: boolean
  unitLabel: string
}

export interface PricingPackage {
  id: string
  name: string
  description: string
  features: string[]
  priceMinor: number
  recommended: boolean
}

export interface PricingState {
  mode: 'items' | 'packages'
  items: LineItem[]
  packages: PricingPackage[]
  selectedPackageId: string | null
  notes: string
  taxInclusive: boolean
  showOptionalSeparately: boolean
}

export interface Milestone {
  id: string
  name: string
  description: string
  startDate: string
  endDate: string
  duration: string
  deliverables: string
}

export interface TimelineState {
  format: TimelineFormat
  milestones: Milestone[]
}

export interface PaymentItem {
  id: string
  label: string
  kind: 'deposit' | 'milestone' | 'final' | 'retainer'
  amountType: 'percent' | 'fixed'
  percent: number
  amountMinor: number
  due: string
  frequency: BillingFrequency
}

export interface PaymentSchedule {
  items: PaymentItem[]
  notes: string
}

export interface Deliverable {
  id: string
  title: string
  description: string
  completionDate: string
  quantity: string
  revisions: string
  acceptanceCriteria: string
}

export interface ScopeExtras {
  outOfScope: RichDoc
  clientResponsibilities: RichDoc
  assumptions: RichDoc
  dependencies: RichDoc
  revisionPolicy: RichDoc
  showOutOfScope: boolean
  showClientResponsibilities: boolean
  showAssumptions: boolean
  showDependencies: boolean
  showRevisionPolicy: boolean
}

export interface TermsState {
  paymentTerms: RichDoc
  cancellation: RichDoc
  confidentiality: RichDoc
  intellectualProperty: RichDoc
  revisionLimits: RichDoc
  validityDate: string
  general: RichDoc
  sampleNotice: boolean
}

export interface AcceptanceState {
  enabled: boolean
  clientName: string
  companyName: string
  includeSenderSignature: boolean
  note: string
}

export interface DesignSettings {
  primaryColor: string
  secondaryColor: string
  backgroundColor: string
  textColor: string
  mutedColor: string
  headingFont: string
  bodyFont: string
  headingSize: number
  bodySize: number
  sectionSpacing: number
  marginMm: number
  logoPlacement: LogoPlacement
  coverLayout: CoverLayout
  headerText: string
  footerText: string
  showPageNumbers: boolean
  showHeader: boolean
  showFooter: boolean
  tableAppearance: TableAppearance
  coverImageAssetId: string | null
  logoAssetId: string | null
}

export interface Section {
  id: string
  type: SectionType
  title: string
  hidden: boolean
  content: RichDoc
}

export interface Proposal {
  schemaVersion: number
  id: string
  title: string
  status: ProposalStatus
  templateId: TemplateId
  createdAt: string
  updatedAt: string
  currency: CurrencyCode
  pageSize: PageSize
  sender: PartyProfile
  client: PartyProfile
  design: DesignSettings
  sections: Section[]
  pricing: PricingState
  timeline: TimelineState
  payments: PaymentSchedule
  deliverables: Deliverable[]
  scope: ScopeExtras
  terms: TermsState
  acceptance: AcceptanceState
  coverSubtitle: string
  proposalDate: string
  validUntil: string
}

export interface StoredAsset {
  id: string
  name: string
  mime: string
  size: number
  blob: Blob
  createdAt: string
  width?: number
  height?: number
}

export interface AppSettings {
  theme: ThemePreference
  defaultCurrency: CurrencyCode
  defaultPageSize: PageSize
  business: BusinessProfile
}

export interface BackupFile {
  kind: 'proposalzero-backup'
  schemaVersion: number
  exportedAt: string
  proposals: Proposal[]
  clients: ClientProfile[]
  business: BusinessProfile | null
  assets: Array<{
    id: string
    name: string
    mime: string
    size: number
    createdAt: string
    dataUrl: string
  }>
}

export interface ProposalExportFile {
  kind: 'proposalzero-proposal'
  schemaVersion: number
  exportedAt: string
  proposal: Proposal
}
