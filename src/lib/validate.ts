import {
  CURRENCIES,
  PAGE_SIZES,
  PROPOSAL_STATUSES,
  SCHEMA_VERSION,
  SECTION_TYPES,
  TEMPLATE_IDS,
  type BackupFile,
  type ClientProfile,
  type Proposal,
  type ProposalExportFile,
} from '../types/proposal'
import { sanitizeDoc } from './richtext'
import { isTemplateId } from '../data/templates'

export class ImportError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'ImportError'
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback
}

export function validateProposal(input: unknown): Proposal {
  if (!isRecord(input)) throw new ImportError('The file does not contain a proposal object.')
  if (typeof input.id !== 'string' || !input.id) throw new ImportError('The proposal is missing an id.')
  if (typeof input.title !== 'string') throw new ImportError('The proposal is missing a title.')
  if (!Array.isArray(input.sections)) throw new ImportError('The proposal is missing sections.')
  if (!isRecord(input.pricing) || !Array.isArray(input.pricing.items)) {
    throw new ImportError('The proposal pricing data is invalid.')
  }
  const templateId = asString(input.templateId, 'minimal')
  if (!isTemplateId(templateId)) throw new ImportError('The proposal uses an unknown template.')
  const status = asString(input.status, 'draft')
  if (!(PROPOSAL_STATUSES as readonly string[]).includes(status)) {
    throw new ImportError('The proposal status is invalid.')
  }
  const currency = asString(input.currency, 'USD')
  if (!(CURRENCIES as readonly string[]).includes(currency)) {
    throw new ImportError('The proposal currency is not supported.')
  }
  const pageSize = asString(input.pageSize, 'a4')
  if (!(PAGE_SIZES as readonly string[]).includes(pageSize)) {
    throw new ImportError('The proposal page size is invalid.')
  }

  const proposal = input as unknown as Proposal
  proposal.schemaVersion = typeof input.schemaVersion === 'number' ? input.schemaVersion : SCHEMA_VERSION
  proposal.sections = proposal.sections.map((section) => {
    if (!SECTION_TYPES.includes(section.type)) {
      throw new ImportError('A section has an unknown type.')
    }
    return { ...section, content: sanitizeDoc(section.content) }
  })
  if (!TEMPLATE_IDS.includes(proposal.templateId)) {
    throw new ImportError('The proposal uses an unknown template.')
  }
  return migrateProposal(proposal)
}

export function migrateProposal(proposal: Proposal): Proposal {
  if (proposal.schemaVersion > SCHEMA_VERSION) {
    throw new ImportError('This proposal was created by a newer version of ProposalZero.')
  }
  return { ...proposal, schemaVersion: SCHEMA_VERSION }
}

export function parseProposalFile(raw: unknown): Proposal {
  if (isRecord(raw) && raw.kind === 'proposalzero-proposal') {
    const file = raw as unknown as ProposalExportFile
    return validateProposal(file.proposal)
  }
  return validateProposal(raw)
}

export function parseBackupFile(raw: unknown): BackupFile {
  if (!isRecord(raw) || raw.kind !== 'proposalzero-backup') {
    throw new ImportError('This file is not a ProposalZero backup.')
  }
  if (!Array.isArray(raw.proposals)) throw new ImportError('The backup is missing proposals.')
  const proposals = raw.proposals.map((item) => validateProposal(item))
  const clients = Array.isArray(raw.clients) ? (raw.clients as ClientProfile[]) : []
  return {
    kind: 'proposalzero-backup',
    schemaVersion: typeof raw.schemaVersion === 'number' ? raw.schemaVersion : SCHEMA_VERSION,
    exportedAt: asString(raw.exportedAt, new Date().toISOString()),
    proposals,
    clients,
    business: isRecord(raw.business) ? (raw.business as unknown as BackupFile['business']) : null,
    assets: Array.isArray(raw.assets) ? (raw.assets as BackupFile['assets']) : [],
  }
}

export function parseJsonText(text: string): unknown {
  try {
    return JSON.parse(text) as unknown
  } catch {
    throw new ImportError('The file is not valid JSON.')
  }
}
