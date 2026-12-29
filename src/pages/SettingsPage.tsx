import { useState } from 'react'
import { useAppStore } from '../store/appStore'
import { CURRENCIES, PAGE_SIZES, type CurrencyCode, type PageSize, type ThemePreference } from '../types/proposal'
import { downloadText } from '../lib/download'
import { parseBackupFile, parseJsonText } from '../lib/validate'
import { emptyParty } from '../data/defaults'

export default function SettingsPage() {
  const settings = useAppStore((state) => state.settings)
  const updateSettings = useAppStore((state) => state.updateSettings)
  const setTheme = useAppStore((state) => state.setTheme)
  const exportBackup = useAppStore((state) => state.exportBackup)
  const importBackup = useAppStore((state) => state.importBackup)
  const resetAll = useAppStore((state) => state.resetAll)
  const clients = useAppStore((state) => state.clients)
  const addClient = useAppStore((state) => state.addClient)
  const removeClient = useAppStore((state) => state.removeClient)
  const toast = useAppStore((state) => state.toast)
  const [confirmReset, setConfirmReset] = useState(false)
  const [clientName, setClientName] = useState('')
  const business = settings.business

  return (
    <main className="page-wrap section" style={{ display: 'grid', gap: 20 }}>
      <h1>Settings</h1>
      <section className="surface" style={{ padding: 16, display: 'grid', gap: 10 }}>
        <h2>Appearance</h2>
        <label className="field">Theme
          <select className="select" value={settings.theme} onChange={(event) => setTheme(event.target.value as ThemePreference)}>
            <option value="light">Light</option>
            <option value="dark">Dark</option>
            <option value="system">System</option>
          </select>
        </label>
        <p className="muted">Dark mode changes the application interface. Proposal documents keep their own design.</p>
      </section>

      <section className="surface" style={{ padding: 16, display: 'grid', gap: 10 }}>
        <h2>Defaults</h2>
        <label className="field">Default currency
          <select className="select" value={settings.defaultCurrency} onChange={(event) => updateSettings({ defaultCurrency: event.target.value as CurrencyCode })}>
            {CURRENCIES.map((code) => <option key={code}>{code}</option>)}
          </select>
        </label>
        <label className="field">Default page size
          <select className="select" value={settings.defaultPageSize} onChange={(event) => updateSettings({ defaultPageSize: event.target.value as PageSize })}>
            {PAGE_SIZES.map((size) => <option key={size} value={size}>{size === 'a4' ? 'A4' : 'US Letter'}</option>)}
          </select>
        </label>
      </section>

      <section className="surface" style={{ padding: 16, display: 'grid', gap: 10 }}>
        <h2>Business profile</h2>
        {([
          ['company', 'Company'],
          ['contactName', 'Contact name'],
          ['jobTitle', 'Job title'],
          ['email', 'Email'],
          ['phone', 'Phone'],
          ['website', 'Website'],
          ['address', 'Address'],
        ] as const).map(([field, label]) => (
          <label key={field} className="field">{label}
            <input className="input" value={business[field]} onChange={(event) => updateSettings({ business: { ...business, [field]: event.target.value } })} />
          </label>
        ))}
        <label className="field">Default payment terms
          <input className="input" value={business.defaultPaymentTerms} onChange={(event) => updateSettings({ business: { ...business, defaultPaymentTerms: event.target.value } })} />
        </label>
        <label className="field">Brand primary
          <input className="input" type="color" value={business.primaryColor} onChange={(event) => updateSettings({ business: { ...business, primaryColor: event.target.value } })} />
        </label>
      </section>

      <section className="surface" style={{ padding: 16, display: 'grid', gap: 10 }}>
        <h2>Client profiles</h2>
        <div style={{ display: 'flex', gap: 8 }}>
          <input className="input" placeholder="Client company" value={clientName} onChange={(event) => setClientName(event.target.value)} />
          <button className="btn btn-secondary" type="button" onClick={() => {
            if (!clientName.trim()) return
            void addClient({ ...emptyParty(), company: clientName.trim() })
            setClientName('')
          }}>Save client</button>
        </div>
        {clients.map((client) => (
          <div key={client.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
            <span>{client.company || client.contactName}</span>
            <button className="btn btn-secondary btn-small" type="button" onClick={() => void removeClient(client.id)}>Remove</button>
          </div>
        ))}
      </section>

      <section className="surface" style={{ padding: 16, display: 'grid', gap: 10 }}>
        <h2>Backup</h2>
        <p className="muted">Clearing browser data can delete locally stored proposals. Download a backup regularly.</p>
        <button className="btn btn-secondary" type="button" onClick={() => void exportBackup().then((backup) => downloadText(JSON.stringify(backup), 'proposalzero-backup.json'))}>Download backup</button>
        <label className="btn btn-secondary">Restore backup
          <input hidden type="file" accept="application/json" onChange={(event) => {
            const file = event.target.files?.[0]
            if (!file) return
            void file.text().then((text) => importBackup(parseBackupFile(parseJsonText(text)))).then(() => toast('Backup restored.', 'success')).catch((error: unknown) => toast(error instanceof Error ? error.message : 'Restore failed.', 'error'))
          }} />
        </label>
      </section>

      <section className="surface" style={{ padding: 16 }}>
        <h2>Keyboard shortcuts</h2>
        <ul>
          <li>Ctrl/Cmd + S: Save</li>
          <li>Ctrl/Cmd + Z: Undo</li>
          <li>Ctrl/Cmd + Shift + Z: Redo</li>
          <li>Ctrl/Cmd + P: Print</li>
          <li>Escape: Close panels or dialogs</li>
        </ul>
      </section>

      <section className="surface" style={{ padding: 16 }}>
        <h2>Reset local data</h2>
        <button className="btn btn-danger" type="button" onClick={() => setConfirmReset(true)}>Reset application data</button>
      </section>

      {confirmReset ? (
        <div className="dialog-backdrop">
          <div className="dialog" role="dialog" aria-modal="true" aria-labelledby="reset-title">
            <h2 id="reset-title">Reset all local data?</h2>
            <p>This deletes proposals, clients, images, and settings stored in this browser.</p>
            <div style={{ display: 'flex', gap: 8 }}>
              <button className="btn btn-danger" type="button" onClick={() => void resetAll().then(() => setConfirmReset(false))}>Reset</button>
              <button className="btn btn-secondary" type="button" onClick={() => setConfirmReset(false)}>Cancel</button>
            </div>
          </div>
        </div>
      ) : null}
    </main>
  )
}
