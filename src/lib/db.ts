import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import type {
  AppSettings,
  BusinessProfile,
  ClientProfile,
  Proposal,
  StoredAsset,
} from '../types/proposal'
import { SCHEMA_VERSION } from '../types/proposal'
import { defaultSettings } from '../data/defaults'
import { migrateProposal } from './validate'

interface ProposalZeroDB extends DBSchema {
  proposals: { key: string; value: Proposal }
  clients: { key: string; value: ClientProfile }
  assets: { key: string; value: StoredAsset }
  meta: { key: string; value: { key: string; value: unknown } }
}

const DB_NAME = 'proposalzero'
const DB_VERSION = 1
const SETTINGS_KEY = 'proposalzero.settings'

let dbPromise: Promise<IDBPDatabase<ProposalZeroDB>> | null = null

function getDb() {
  if (!dbPromise) {
    dbPromise = openDB<ProposalZeroDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('proposals')) db.createObjectStore('proposals', { keyPath: 'id' })
        if (!db.objectStoreNames.contains('clients')) db.createObjectStore('clients', { keyPath: 'id' })
        if (!db.objectStoreNames.contains('assets')) db.createObjectStore('assets', { keyPath: 'id' })
        if (!db.objectStoreNames.contains('meta')) db.createObjectStore('meta', { keyPath: 'key' })
      },
    })
  }
  return dbPromise
}

export async function listProposals(): Promise<Proposal[]> {
  const db = await getDb()
  const rows = await db.getAll('proposals')
  return rows.map((row) => migrateProposal(row)).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
}

export async function getProposal(id: string): Promise<Proposal | undefined> {
  const db = await getDb()
  const row = await db.get('proposals', id)
  return row ? migrateProposal(row) : undefined
}

export async function saveProposal(proposal: Proposal): Promise<void> {
  const db = await getDb()
  await db.put('proposals', { ...proposal, schemaVersion: SCHEMA_VERSION })
}

export async function deleteProposal(id: string): Promise<void> {
  const db = await getDb()
  await db.delete('proposals', id)
}

export async function listClients(): Promise<ClientProfile[]> {
  const db = await getDb()
  return (await db.getAll('clients')).sort((a, b) => a.company.localeCompare(b.company))
}

export async function saveClient(client: ClientProfile): Promise<void> {
  const db = await getDb()
  await db.put('clients', client)
}

export async function deleteClient(id: string): Promise<void> {
  const db = await getDb()
  await db.delete('clients', id)
}

export async function saveAsset(asset: StoredAsset): Promise<void> {
  const db = await getDb()
  await db.put('assets', asset)
}

export async function getAsset(id: string): Promise<StoredAsset | undefined> {
  const db = await getDb()
  return db.get('assets', id)
}

export async function listAssets(): Promise<StoredAsset[]> {
  const db = await getDb()
  return db.getAll('assets')
}

export async function deleteAsset(id: string): Promise<void> {
  const db = await getDb()
  await db.delete('assets', id)
}

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY)
    if (!raw) return defaultSettings()
    const parsed = JSON.parse(raw) as AppSettings
    return {
      ...defaultSettings(),
      ...parsed,
      business: { ...defaultSettings().business, ...parsed.business },
    }
  } catch {
    return defaultSettings()
  }
}

export function saveSettings(settings: AppSettings) {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
}

export async function saveBusinessMeta(business: BusinessProfile) {
  const db = await getDb()
  await db.put('meta', { key: 'business', value: business })
}

export async function clearAllData(): Promise<void> {
  const db = await getDb()
  await Promise.all([
    db.clear('proposals'),
    db.clear('clients'),
    db.clear('assets'),
    db.clear('meta'),
  ])
  localStorage.removeItem(SETTINGS_KEY)
}

export async function estimateStorage(): Promise<{ usage: number; quota: number } | null> {
  if (!navigator.storage?.estimate) return null
  const estimate = await navigator.storage.estimate()
  return { usage: estimate.usage ?? 0, quota: estimate.quota ?? 0 }
}

export function isQuotaError(error: unknown): boolean {
  return error instanceof DOMException && (error.name === 'QuotaExceededError' || error.code === 22)
}
