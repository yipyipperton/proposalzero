import { useState } from 'react'
import { Download } from 'lucide-react'
import type { Proposal } from '../../types/proposal'
import { useAppStore } from '../../store/appStore'

export function ExportButton({ proposal, compact = false }: { proposal: Proposal; compact?: boolean }) {
  const toast = useAppStore((state) => state.toast)
  const [busy, setBusy] = useState(false)

  const onExport = async () => {
    setBusy(true)
    try {
      const { downloadProposalPdf } = await import('./exportPdf')
      const filename = await downloadProposalPdf(proposal)
      toast(`Downloaded ${filename}`, 'success')
    } catch (error) {
      toast(error instanceof Error ? error.message : 'PDF export failed.', 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <button className={compact ? 'btn btn-accent btn-small' : 'btn btn-accent'} type="button" onClick={() => void onExport()} disabled={busy}>
      <Download size={16} />
      {busy ? 'Exporting…' : 'Export PDF'}
    </button>
  )
}
