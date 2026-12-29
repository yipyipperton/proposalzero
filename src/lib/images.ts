import DOMPurify from 'dompurify'
import { createId, nowIso } from './ids'
import type { StoredAsset } from '../types/proposal'

export const MAX_IMAGE_BYTES = 8 * 1024 * 1024
export const ACCEPTED_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml']

export interface PreparedImage {
  asset: StoredAsset
  previewUrl: string
}

export function validateImageFile(file: File): string | null {
  if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) {
    return 'Use a PNG, JPG, WebP, or SVG image.'
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return 'Images must be 8 MB or smaller.'
  }
  return null
}

export async function prepareImage(file: File): Promise<PreparedImage> {
  const error = validateImageFile(file)
  if (error) throw new Error(error)

  if (file.type === 'image/svg+xml') {
    const raw = await file.text()
    const clean = sanitizeSvg(raw)
    const blob = new Blob([clean], { type: 'image/svg+xml' })
    const asset: StoredAsset = {
      id: createId('asset'),
      name: file.name,
      mime: 'image/svg+xml',
      size: blob.size,
      blob,
      createdAt: nowIso(),
    }
    return { asset, previewUrl: URL.createObjectURL(blob) }
  }

  const compressed = await compressRaster(file)
  const asset: StoredAsset = {
    id: createId('asset'),
    name: file.name,
    mime: compressed.blob.type,
    size: compressed.blob.size,
    blob: compressed.blob,
    createdAt: nowIso(),
    width: compressed.width,
    height: compressed.height,
  }
  return { asset, previewUrl: URL.createObjectURL(compressed.blob) }
}

export function sanitizeSvg(raw: string): string {
  const clean = DOMPurify.sanitize(raw, {
    USE_PROFILES: { svg: true, svgFilters: true },
    FORBID_TAGS: ['script', 'foreignObject', 'iframe', 'object', 'embed'],
    FORBID_ATTR: ['onload', 'onclick', 'onerror', 'onmouseover'],
  })
  if (!clean.includes('<svg')) {
    throw new Error('The SVG file could not be sanitized.')
  }
  return clean
}

async function compressRaster(file: File): Promise<{ blob: Blob; width: number; height: number }> {
  const bitmap = await createImageBitmap(file)
  const maxEdge = 1800
  const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height))
  const width = Math.max(1, Math.round(bitmap.width * scale))
  const height = Math.max(1, Math.round(bitmap.height * scale))
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    bitmap.close()
    return { blob: file, width: bitmap.width, height: bitmap.height }
  }
  ctx.drawImage(bitmap, 0, 0, width, height)
  bitmap.close()
  const mime = file.type === 'image/png' ? 'image/png' : 'image/jpeg'
  const quality = mime === 'image/jpeg' ? 0.86 : undefined
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((result) => {
      if (result) resolve(result)
      else reject(new Error('Image compression failed.'))
    }, mime, quality)
  })
  return { blob, width, height }
}

export async function cropImage(
  blob: Blob,
  crop: { x: number; y: number; width: number; height: number },
): Promise<Blob> {
  const bitmap = await createImageBitmap(blob)
  const canvas = document.createElement('canvas')
  const width = Math.max(1, Math.round(crop.width))
  const height = Math.max(1, Math.round(crop.height))
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    bitmap.close()
    throw new Error('Cropping is not available in this browser.')
  }
  ctx.drawImage(bitmap, crop.x, crop.y, crop.width, crop.height, 0, 0, width, height)
  bitmap.close()
  const mime = blob.type === 'image/png' ? 'image/png' : 'image/jpeg'
  return new Promise((resolve, reject) => {
    canvas.toBlob((result) => {
      if (result) resolve(result)
      else reject(new Error('Crop failed.'))
    }, mime, 0.9)
  })
}

export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(new Error('Could not read image data.'))
    reader.readAsDataURL(blob)
  })
}

export async function dataUrlToBlob(dataUrl: string): Promise<Blob> {
  const response = await fetch(dataUrl)
  return response.blob()
}
