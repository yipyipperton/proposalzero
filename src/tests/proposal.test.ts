import { beforeEach, describe, expect, it } from 'vitest'
import { createBlankProposal, duplicateProposal } from '../data/defaults'
import { SAMPLES } from '../data/samples'
import { deleteProposal, getProposal, listProposals, saveProposal } from '../lib/db'
import { parseBackupFile, parseJsonText, parseProposalFile, ImportError } from '../lib/validate'
import { proposalFilename } from '../lib/filename'
import { templateById } from '../data/templates'
import { useAppStore } from '../store/appStore'

describe('proposals', () => {
  beforeEach(async () => {
    await useAppStore.getState().resetAll()
    await useAppStore.getState().refresh()
  })

  it('creates, duplicates, and deletes proposals', async () => {
    const created = await useAppStore.getState().createProposal('minimal', 'Website proposal')
    expect(created.title).toBe('Website proposal')
    const copy = await useAppStore.getState().duplicate(created.id)
    expect(copy?.title).toBe('Website proposal copy')
    expect(copy?.id).not.toBe(created.id)
    await useAppStore.getState().removeProposal(created.id)
    expect(await getProposal(created.id)).toBeUndefined()
    expect((await listProposals()).some((item) => item.id === copy?.id)).toBe(true)
  })

  it('persists proposals in IndexedDB', async () => {
    const proposal = createBlankProposal({ title: 'Persisted' })
    await saveProposal(proposal)
    const loaded = await getProposal(proposal.id)
    expect(loaded?.title).toBe('Persisted')
    await deleteProposal(proposal.id)
  })

  it('switches templates without deleting content', () => {
    const proposal = SAMPLES[0].build()
    const summary = proposal.sections.find((section) => section.type === 'summary')?.content
    proposal.templateId = 'editorial'
    proposal.design = { ...templateById('editorial').design }
    expect(proposal.sections.find((section) => section.type === 'summary')?.content).toEqual(summary)
    expect(proposal.design.headingFont).toBe('Fraunces')
  })

  it('supports undo and redo in the editor store', async () => {
    const created = await useAppStore.getState().createProposal()
    await useAppStore.getState().openProposal(created.id)
    useAppStore.getState().updateCurrent((proposal) => ({ ...proposal, title: 'Changed' }))
    expect(useAppStore.getState().current?.title).toBe('Changed')
    useAppStore.getState().undo()
    expect(useAppStore.getState().current?.title).toBe(created.title)
    useAppStore.getState().redo()
    expect(useAppStore.getState().current?.title).toBe('Changed')
  })

  it('validates imports and rejects malformed JSON', () => {
    const proposal = createBlankProposal({ title: 'Export me' })
    const parsed = parseProposalFile({ kind: 'proposalzero-proposal', schemaVersion: 1, exportedAt: proposal.createdAt, proposal })
    expect(parsed.title).toBe('Export me')
    expect(() => parseJsonText('{')).toThrow(ImportError)
    expect(() => parseBackupFile({ kind: 'nope' })).toThrow(ImportError)
    expect(() => parseProposalFile({ title: 'Missing fields' })).toThrow(ImportError)
  })

  it('builds a sensible PDF filename', () => {
    expect(proposalFilename('Cedar Lane Dental', 'Website redesign')).toBe('Cedar-Lane-Dental-Website-redesign.pdf')
  })

  it('duplicates without sharing the original id', () => {
    const original = createBlankProposal()
    const copy = duplicateProposal(original)
    expect(copy.id).not.toBe(original.id)
    expect(copy.status).toBe('draft')
  })
})
