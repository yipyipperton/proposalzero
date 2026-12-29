import type { PageSize } from '../../types/proposal'

export function pagePixels(size: PageSize): { width: number; height: number } {
  if (size === 'letter') return { width: 816, height: 1056 }
  return { width: 794, height: 1123 }
}

export function pagePoints(size: PageSize): { width: number; height: number } {
  if (size === 'letter') return { width: 612, height: 792 }
  return { width: 595.28, height: 841.89 }
}
