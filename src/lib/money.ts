import { CURRENCIES, type CurrencyCode } from '../types/proposal'

export interface CurrencyInfo {
  code: CurrencyCode
  decimals: number
  label: string
}

export const CURRENCY_INFO: Record<CurrencyCode, CurrencyInfo> = {
  USD: { code: 'USD', decimals: 2, label: 'US Dollar' },
  CAD: { code: 'CAD', decimals: 2, label: 'Canadian Dollar' },
  GBP: { code: 'GBP', decimals: 2, label: 'British Pound' },
  EUR: { code: 'EUR', decimals: 2, label: 'Euro' },
  AUD: { code: 'AUD', decimals: 2, label: 'Australian Dollar' },
  AED: { code: 'AED', decimals: 2, label: 'UAE Dirham' },
  INR: { code: 'INR', decimals: 2, label: 'Indian Rupee' },
  SAR: { code: 'SAR', decimals: 2, label: 'Saudi Riyal' },
  SGD: { code: 'SGD', decimals: 2, label: 'Singapore Dollar' },
  JPY: { code: 'JPY', decimals: 0, label: 'Japanese Yen' },
}

export function isCurrencyCode(value: string): value is CurrencyCode {
  return (CURRENCIES as readonly string[]).includes(value)
}

export function currencyDecimals(code: CurrencyCode): number {
  return CURRENCY_INFO[code].decimals
}

export function minorFactor(code: CurrencyCode): number {
  return 10 ** currencyDecimals(code)
}

/** Convert a major-unit amount to integer minor units using half-up rounding. */
export function toMinor(amount: number, code: CurrencyCode): number {
  if (!Number.isFinite(amount)) return 0
  const factor = minorFactor(code)
  return Math.round(amount * factor)
}

export function fromMinor(minor: number, code: CurrencyCode): number {
  return minor / minorFactor(code)
}

export function parseMajorInput(raw: string, code: CurrencyCode): number | null {
  const trimmed = raw.trim().replace(/,/g, '')
  if (!trimmed) return 0
  if (!/^-?\d+(\.\d+)?$/.test(trimmed)) return null
  const value = Number(trimmed)
  if (!Number.isFinite(value)) return null
  return toMinor(value, code)
}

export function formatMinor(
  minor: number,
  code: CurrencyCode,
  locale = 'en-US',
): string {
  const decimals = currencyDecimals(code)
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: code,
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    }).format(fromMinor(minor, code))
  } catch {
    const amount = fromMinor(minor, code).toFixed(decimals)
    return `${code} ${amount}`
  }
}

export function formatMajorInput(minor: number, code: CurrencyCode): string {
  return fromMinor(minor, code).toFixed(currencyDecimals(code))
}

export function clampMinor(value: number): number {
  if (!Number.isFinite(value)) return 0
  return Math.round(value)
}

export function percentOf(minor: number, percent: number): number {
  if (!Number.isFinite(percent)) return 0
  return Math.round((minor * percent) / 100)
}

export function addMinor(...values: number[]): number {
  return values.reduce((sum, value) => sum + clampMinor(value), 0)
}
