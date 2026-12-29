import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useAppStore } from '../store/appStore'
import { PROPOSAL_STATUSES, type Proposal, type ProposalStatus, type TemplateId } from '../types/proposal'
import { calculatePricing } from '../lib/pricing'
import { formatMinor } from '../lib/money'
import { formatRelative } from '../lib/dates'
import { downloadText } from '../lib/download'
import { jsonFilename } from '../lib/filename'
import { parseBackupFile, parseJsonText, parseProposalFile } from '../lib/validate'
import { isTemplateId } from '../data/templates'
import { CoverThumb } from '../features/document/DocumentPages'
import { ScaledFrame } from '../components/ScaledFrame'
import { pagePixels } from '../features/document/pageSize'
import { SAMPLES } from '../data/samples'

export default function DashboardPage() {
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const proposals = useAppStore((state) => state.proposals)
  const createProposal = useAppStore((state) => state.createProposal)
  const createFromSample = useAppStore((state) => state.createFromSample)
  const duplicate = useAppStore((state) => state.duplicate)
  const removeProposal = useAppStore((state) => state.removeProposal)
  const renameProposal = useAppStore((state) => state.renameProposal)
  const setStatus = useAppStore((state) => state.setStatus)
  const exportProposalJson = useAppStore((state) => state.exportProposalJson)
  const importProposal = useAppStore((state) => state.importProposal)
  const exportBackup = useAppStore((state) => state.exportBackup)
  const importBackup = useAppStore((state) => state.importBackup)
  const toast = useAppStore((state) => state.toast)
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<'updated' | 'created' | 'name'>('updated')
  const [status, setStatusFilter] = useState<'all' | ProposalStatus>('all')
  const [pendingDelete, setPendingDelete] = useState<Proposal | null>(null)

  useEffect(() => {
    const template = params.get('template')
    const wantsNew = params.get('new')
    if (!template && !wantsNew) return
    const templateId = template && isTemplateId(template) ? template : 'minimal'
    void createProposal(templateId as TemplateId).then((proposal) => {
      setParams({})
      navigate(`/editor/${proposal.id}`)
    })
  }, [params, createProposal, navigate, setParams])

  const visible = useMemo(() => {
    const filtered = proposals.filter((proposal) => {
      const haystack = `${proposal.title} ${proposal.client.company} ${proposal.client.contactName}`.toLowerCase()
      return haystack.includes(query.toLowerCase()) && (status === 'all' || proposal.status === status)
    })
    return filtered.sort((a, b) => {
      if (sort === 'name') return a.title.localeCompare(b.title)
      if (sort === 'created') return b.createdAt.localeCompare(a.createdAt)
      return b.updatedAt.localeCompare(a.updatedAt)
    })
  }, [proposals, query, sort, status])

  const onImport = async (file: File | undefined, backup = false) => {
    if (!file) return
    try {
      const raw = parseJsonText(await file.text())
      if (backup) {
        await importBackup(parseBackupFile(raw))
        toast('Backup restored.', 'success')
      } else {
        const proposal = await importProposal(parseProposalFile(raw))
        toast('Proposal imported.', 'success')
        navigate(`/editor/${proposal.id}`)
      }
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Import failed.', 'error')
    }
  }

  return (
    <main className="page-wrap section">
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
        <div>
          <h1>Proposals</h1>
          <p className="muted">Stored only in this browser. Status is set by you and does not track client activity.</p>
        </div>
        <button className="btn btn-accent" type="button" onClick={() => void createProposal().then((proposal) => navigate(`/editor/${proposal.id}`))}>New proposal</button>
      </div>

      <div className="grid-2" style={{ margin: '20px 0' }}>
        <input className="input" placeholder="Search proposals" value={query} onChange={(event) => setQuery(event.target.value)} />
        <div style={{ display: 'flex', gap: 8 }}>
          <select className="select" value={sort} onChange={(event) => setSort(event.target.value as typeof sort)} aria-label="Sort proposals">
            <option value="updated">Last modified</option>
            <option value="created">Creation date</option>
            <option value="name">Name</option>
          </select>
          <select className="select" value={status} onChange={(event) => setStatusFilter(event.target.value as typeof status)} aria-label="Filter by status">
            <option value="all">All statuses</option>
            {PROPOSAL_STATUSES.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 20 }}>
        <label className="btn btn-secondary">Import JSON<input hidden type="file" accept="application/json" onChange={(event) => void onImport(event.target.files?.[0])} /></label>
        <button className="btn btn-secondary" type="button" onClick={() => void exportBackup().then((backup) => downloadText(JSON.stringify(backup), 'proposalzero-backup.json'))}>Export backup</button>
        <label className="btn btn-secondary">Restore backup<input hidden type="file" accept="application/json" onChange={(event) => void onImport(event.target.files?.[0], true)} /></label>
        <Link className="btn btn-secondary" to="/templates">Explore templates</Link>
      </div>

      {visible.length === 0 ? (
        <div className="surface" style={{ padding: 28 }}>
          <h2>No proposals yet</h2>
          <p className="muted">Create a blank proposal, start from a template, or open a sample.</p>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button className="btn btn-accent" type="button" onClick={() => void createProposal().then((proposal) => navigate(`/editor/${proposal.id}`))}>Create a proposal</button>
            <Link className="btn btn-secondary" to="/templates">Explore templates</Link>
            <button className="btn btn-secondary" type="button" onClick={() => void createFromSample(SAMPLES[0].build()).then((proposal) => navigate(`/editor/${proposal.id}`))}>Open a sample</button>
          </div>
        </div>
      ) : (
        <div className="grid-2">
          {visible.map((proposal) => {
            const value = calculatePricing(proposal.pricing).proposalValueMinor
            const size = pagePixels(proposal.pageSize)
            return (
              <article key={proposal.id} className="proposal-card">
                <div className="template-thumb" style={{ marginBottom: 12 }}>
                  <ScaledFrame width={size.width}><CoverThumb proposal={proposal} /></ScaledFrame>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                  <h2 style={{ fontSize: 20, margin: 0 }}>{proposal.title}</h2>
                  <span className={`badge status-${proposal.status}`}>{proposal.status}</span>
                </div>
                <p className="muted">{proposal.client.company || 'No client'} · {formatMinor(value, proposal.currency)} · {formatRelative(proposal.updatedAt)}</p>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  <Link className="btn btn-accent btn-small" to={`/editor/${proposal.id}`}>Open</Link>
                  <button className="btn btn-secondary btn-small" type="button" onClick={() => {
                    const title = window.prompt('Rename proposal', proposal.title)
                    if (title) void renameProposal(proposal.id, title)
                  }}>Rename</button>
                  <button className="btn btn-secondary btn-small" type="button" onClick={() => void duplicate(proposal.id)}>Duplicate</button>
                  <select className="select" style={{ width: 130 }} value={proposal.status} aria-label={`Status for ${proposal.title}`} onChange={(event) => void setStatus(proposal.id, event.target.value as ProposalStatus)}>
                    {PROPOSAL_STATUSES.map((item) => <option key={item}>{item}</option>)}
                  </select>
                  <button className="btn btn-secondary btn-small" type="button" onClick={() => void exportProposalJson(proposal.id).then((file) => file && downloadText(JSON.stringify(file, null, 2), jsonFilename(proposal.title)))}>Export JSON</button>
                  <button className="btn btn-secondary btn-small" type="button" onClick={() => setPendingDelete(proposal)}>Delete</button>
                </div>
              </article>
            )
          })}
        </div>
      )}

      {pendingDelete ? (
        <div className="dialog-backdrop" role="presentation">
          <div className="dialog" role="dialog" aria-modal="true" aria-labelledby="delete-title">
            <h2 id="delete-title">Delete proposal?</h2>
            <p>This removes “{pendingDelete.title}” from this browser.</p>
            <div style={{ display: 'flex', gap: 8 }}>
              <button className="btn btn-danger" type="button" onClick={() => void removeProposal(pendingDelete.id).then(() => setPendingDelete(null))}>Delete</button>
              <button className="btn btn-secondary" type="button" onClick={() => setPendingDelete(null)}>Cancel</button>
            </div>
          </div>
        </div>
      ) : null}
    </main>
  )
}
