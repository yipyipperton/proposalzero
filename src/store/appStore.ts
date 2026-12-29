import { create } from 'zustand'
import type {
  AppSettings,
  ClientProfile,
  Proposal,
  ProposalStatus,
  StoredAsset,
  TemplateId,
  ThemePreference,
} from '../types/proposal'
import {
  clearAllData,
  deleteClient,
  deleteProposal,
  getAsset,
  getProposal,
  isQuotaError,
  listClients,
  listProposals,
  loadSettings,
  saveAsset,
  saveClient,
  saveProposal,
  saveSettings,
} from '../lib/db'
import { createBlankProposal, duplicateProposal } from '../data/defaults'
import { templateById } from '../data/templates'
import { createId, nowIso } from '../lib/ids'
import { blobToDataUrl, dataUrlToBlob } from '../lib/images'
import type { BackupFile, ProposalExportFile } from '../types/proposal'
import { SCHEMA_VERSION } from '../types/proposal'

const HISTORY_LIMIT = 50

export interface ToastMessage {
  id: string
  title: string
  tone: 'info' | 'success' | 'error'
}

interface AppState {
  ready: boolean
  proposals: Proposal[]
  clients: ClientProfile[]
  settings: AppSettings
  assetUrls: Record<string, string>
  current: Proposal | null
  past: Proposal[]
  future: Proposal[]
  dirty: boolean
  saveState: 'idle' | 'saving' | 'saved' | 'error'
  lastSavedAt: string | null
  saveError: string | null
  toasts: ToastMessage[]
  init: () => Promise<void>
  refresh: () => Promise<void>
  toast: (title: string, tone?: ToastMessage['tone']) => void
  dismissToast: (id: string) => void
  setTheme: (theme: ThemePreference) => void
  updateSettings: (patch: Partial<AppSettings>) => void
  createProposal: (templateId?: TemplateId, title?: string) => Promise<Proposal>
  createFromSample: (proposal: Proposal) => Promise<Proposal>
  openProposal: (id: string) => Promise<Proposal | null>
  closeEditor: () => void
  updateCurrent: (updater: (proposal: Proposal) => Proposal, recordHistory?: boolean) => void
  renameProposal: (id: string, title: string) => Promise<void>
  setStatus: (id: string, status: ProposalStatus) => Promise<void>
  duplicate: (id: string) => Promise<Proposal | null>
  removeProposal: (id: string) => Promise<void>
  undo: () => void
  redo: () => void
  saveNow: () => Promise<void>
  switchTemplate: (templateId: TemplateId) => void
  resetDesign: () => void
  addClient: (client: Omit<ClientProfile, 'id' | 'updatedAt'>) => Promise<ClientProfile>
  updateClient: (client: ClientProfile) => Promise<void>
  removeClient: (id: string) => Promise<void>
  storeAsset: (asset: StoredAsset) => Promise<string>
  ensureAssetUrl: (id: string) => Promise<string | null>
  exportProposalJson: (id: string) => Promise<ProposalExportFile | null>
  importProposal: (proposal: Proposal) => Promise<Proposal>
  exportBackup: () => Promise<BackupFile>
  importBackup: (backup: BackupFile) => Promise<void>
  resetAll: () => Promise<void>
}

let saveTimer: number | null = null

function applyTheme(theme: ThemePreference) {
  const dark =
    theme === 'dark' ||
    (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)
  document.documentElement.classList.toggle('dark', dark)
  document.documentElement.style.colorScheme = dark ? 'dark' : 'light'
}

export const useAppStore = create<AppState>((set, get) => ({
  ready: false,
  proposals: [],
  clients: [],
  settings: loadSettings(),
  assetUrls: {},
  current: null,
  past: [],
  future: [],
  dirty: false,
  saveState: 'idle',
  lastSavedAt: null,
  saveError: null,
  toasts: [],

  init: async () => {
    applyTheme(get().settings.theme)
    await get().refresh()
    set({ ready: true })
  },

  refresh: async () => {
    const [proposals, clients] = await Promise.all([listProposals(), listClients()])
    set({ proposals, clients })
  },

  toast: (title, tone = 'info') => {
    const id = createId('toast')
    set((state) => ({ toasts: [...state.toasts, { id, title, tone }] }))
    window.setTimeout(() => get().dismissToast(id), 3200)
  },

  dismissToast: (id) => set((state) => ({ toasts: state.toasts.filter((toast) => toast.id !== id) })),

  setTheme: (theme) => {
    const settings = { ...get().settings, theme }
    saveSettings(settings)
    applyTheme(theme)
    set({ settings })
  },

  updateSettings: (patch) => {
    const settings = { ...get().settings, ...patch }
    saveSettings(settings)
    if (patch.theme) applyTheme(patch.theme)
    set({ settings })
  },

  createProposal: async (templateId = 'minimal', title) => {
    const settings = get().settings
    const proposal = createBlankProposal({
      templateId,
      title,
      currency: settings.defaultCurrency,
      pageSize: settings.defaultPageSize,
      business: settings.business,
    })
    await saveProposal(proposal)
    await get().refresh()
    return proposal
  },

  createFromSample: async (sample) => {
    const stamp = nowIso()
    const proposal = {
      ...structuredClone(sample),
      id: createId('prp'),
      createdAt: stamp,
      updatedAt: stamp,
      status: 'draft' as const,
    }
    await saveProposal(proposal)
    await get().refresh()
    return proposal
  },

  openProposal: async (id) => {
    const proposal = await getProposal(id)
    if (!proposal) return null
    set({
      current: proposal,
      past: [],
      future: [],
      dirty: false,
      saveState: 'saved',
      lastSavedAt: proposal.updatedAt,
      saveError: null,
    })
    return proposal
  },

  closeEditor: () => {
    if (saveTimer) window.clearTimeout(saveTimer)
    set({ current: null, past: [], future: [], dirty: false })
  },

  updateCurrent: (updater, recordHistory = true) => {
    const current = get().current
    if (!current) return
    const next = updater(structuredClone(current))
    next.updatedAt = nowIso()
    set((state) => ({
      current: next,
      past: recordHistory ? [...state.past, current].slice(-HISTORY_LIMIT) : state.past,
      future: recordHistory ? [] : state.future,
      dirty: true,
      saveState: 'idle',
    }))
    if (saveTimer) window.clearTimeout(saveTimer)
    saveTimer = window.setTimeout(() => {
      void get().saveNow()
    }, 600)
  },

  renameProposal: async (id, title) => {
    const proposal = get().proposals.find((item) => item.id === id) ?? (await getProposal(id))
    if (!proposal) return
    const next = { ...proposal, title, updatedAt: nowIso() }
    await saveProposal(next)
    if (get().current?.id === id) set({ current: next })
    await get().refresh()
  },

  setStatus: async (id, status) => {
    const proposal = get().proposals.find((item) => item.id === id) ?? (await getProposal(id))
    if (!proposal) return
    const next = { ...proposal, status, updatedAt: nowIso() }
    await saveProposal(next)
    if (get().current?.id === id) set({ current: next })
    await get().refresh()
  },

  duplicate: async (id) => {
    const proposal = get().proposals.find((item) => item.id === id) ?? (await getProposal(id))
    if (!proposal) return null
    const copy = duplicateProposal(proposal)
    await saveProposal(copy)
    await get().refresh()
    return copy
  },

  removeProposal: async (id) => {
    await deleteProposal(id)
    if (get().current?.id === id) get().closeEditor()
    await get().refresh()
  },

  undo: () => {
    const { past, current, future } = get()
    const previous = past[past.length - 1]
    if (!previous || !current) return
    set({
      current: previous,
      past: past.slice(0, -1),
      future: [current, ...future].slice(0, HISTORY_LIMIT),
      dirty: true,
    })
    void get().saveNow()
  },

  redo: () => {
    const { past, current, future } = get()
    const next = future[0]
    if (!next || !current) return
    set({
      current: next,
      past: [...past, current].slice(-HISTORY_LIMIT),
      future: future.slice(1),
      dirty: true,
    })
    void get().saveNow()
  },

  saveNow: async () => {
    const current = get().current
    if (!current) return
    set({ saveState: 'saving', saveError: null })
    try {
      await saveProposal(current)
      set({ dirty: false, saveState: 'saved', lastSavedAt: nowIso() })
      await get().refresh()
    } catch (error) {
      const message = isQuotaError(error)
        ? 'Storage is full. Export a backup and remove unused proposals or images.'
        : 'Could not save this proposal. Your latest edits are still on screen.'
      set({ saveState: 'error', saveError: message })
      get().toast(message, 'error')
    }
  },

  switchTemplate: (templateId) => {
    get().updateCurrent((proposal) => {
      const design = { ...templateById(templateId).design }
      design.logoAssetId = proposal.design.logoAssetId
      design.coverImageAssetId = proposal.design.coverImageAssetId
      design.headerText = proposal.design.headerText
      design.footerText = proposal.design.footerText
      return { ...proposal, templateId, design }
    })
  },

  resetDesign: () => {
    get().updateCurrent((proposal) => ({
      ...proposal,
      design: {
        ...templateById(proposal.templateId).design,
        logoAssetId: proposal.design.logoAssetId,
        coverImageAssetId: proposal.design.coverImageAssetId,
      },
    }))
  },

  addClient: async (input) => {
    const client: ClientProfile = { ...input, id: createId('cli'), updatedAt: nowIso() }
    await saveClient(client)
    await get().refresh()
    return client
  },

  updateClient: async (client) => {
    await saveClient({ ...client, updatedAt: nowIso() })
    await get().refresh()
  },

  removeClient: async (id) => {
    await deleteClient(id)
    await get().refresh()
  },

  storeAsset: async (asset) => {
    await saveAsset(asset)
    const url = URL.createObjectURL(asset.blob)
    set((state) => ({ assetUrls: { ...state.assetUrls, [asset.id]: url } }))
    return url
  },

  ensureAssetUrl: async (id) => {
    const existing = get().assetUrls[id]
    if (existing) return existing
    const asset = await getAsset(id)
    if (!asset) return null
    const url = URL.createObjectURL(asset.blob)
    set((state) => ({ assetUrls: { ...state.assetUrls, [id]: url } }))
    return url
  },

  exportProposalJson: async (id) => {
    const proposal = get().current?.id === id ? get().current : await getProposal(id)
    if (!proposal) return null
    return {
      kind: 'proposalzero-proposal',
      schemaVersion: SCHEMA_VERSION,
      exportedAt: nowIso(),
      proposal,
    }
  },

  importProposal: async (proposal) => {
    const stamp = nowIso()
    const next = { ...proposal, id: createId('prp'), createdAt: stamp, updatedAt: stamp }
    await saveProposal(next)
    await get().refresh()
    return next
  },

  exportBackup: async () => {
    const [proposals, clients, assets] = await Promise.all([listProposals(), listClients(), import('../lib/db').then((mod) => mod.listAssets())])
    const encoded = await Promise.all(
      assets.map(async (asset) => ({
        id: asset.id,
        name: asset.name,
        mime: asset.mime,
        size: asset.size,
        createdAt: asset.createdAt,
        dataUrl: await blobToDataUrl(asset.blob),
      })),
    )
    return {
      kind: 'proposalzero-backup',
      schemaVersion: SCHEMA_VERSION,
      exportedAt: nowIso(),
      proposals,
      clients,
      business: get().settings.business,
      assets: encoded,
    }
  },

  importBackup: async (backup) => {
    for (const asset of backup.assets) {
      const blob = await dataUrlToBlob(asset.dataUrl)
      await saveAsset({
        id: asset.id,
        name: asset.name,
        mime: asset.mime,
        size: asset.size,
        blob,
        createdAt: asset.createdAt,
      })
    }
    for (const proposal of backup.proposals) await saveProposal(proposal)
    for (const client of backup.clients) await saveClient(client)
    if (backup.business) get().updateSettings({ business: backup.business })
    await get().refresh()
  },

  resetAll: async () => {
    await clearAllData()
    const settings = loadSettings()
    applyTheme(settings.theme)
    set({ settings, current: null, proposals: [], clients: [], assetUrls: {} })
  },
}))
