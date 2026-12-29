import type {
  BillingFrequency,
  LineItem,
  PricingPackage,
  PricingState,
} from '../types/proposal'
import { addMinor, clampMinor, percentOf } from './money'

export interface LineCalculation {
  id: string
  quantity: number
  unitPriceMinor: number
  grossMinor: number
  discountMinor: number
  netMinor: number
  taxMinor: number
  totalMinor: number
  optional: boolean
  frequency: BillingFrequency
}

export interface FrequencyTotals {
  oneTimeMinor: number
  monthlyMinor: number
  quarterlyMinor: number
  annuallyMinor: number
}

export interface PricingTotals {
  lines: LineCalculation[]
  required: FrequencyTotals
  optional: FrequencyTotals
  requiredSubtotalMinor: number
  requiredDiscountMinor: number
  requiredTaxMinor: number
  requiredTotalMinor: number
  optionalTotalMinor: number
  proposalValueMinor: number
  packageMode: boolean
  selectedPackage: PricingPackage | null
}

const EMPTY_FREQ: FrequencyTotals = {
  oneTimeMinor: 0,
  monthlyMinor: 0,
  quarterlyMinor: 0,
  annuallyMinor: 0,
}

export function sanitizeQuantity(value: number): number {
  if (!Number.isFinite(value) || value < 0) return 0
  return Math.round(value * 1000) / 1000
}

export function sanitizeRate(value: number): number {
  if (!Number.isFinite(value) || value < 0) return 0
  return Math.min(value, 100)
}

export function calculateLine(item: LineItem): LineCalculation {
  const quantity = sanitizeQuantity(item.quantity)
  const unitPriceMinor = clampMinor(item.unitPriceMinor)
  const grossMinor = Math.round(quantity * unitPriceMinor)
  let discountMinor = 0
  if (item.discountType === 'percent') {
    discountMinor = percentOf(grossMinor, sanitizeRate(item.discountValue))
  } else if (item.discountType === 'fixed') {
    discountMinor = Math.min(grossMinor, Math.max(0, clampMinor(item.discountValue)))
  }
  const netMinor = Math.max(0, grossMinor - discountMinor)
  const taxMinor = percentOf(netMinor, sanitizeRate(item.taxRate))
  return {
    id: item.id,
    quantity,
    unitPriceMinor,
    grossMinor,
    discountMinor,
    netMinor,
    taxMinor,
    totalMinor: netMinor + taxMinor,
    optional: item.optional,
    frequency: item.frequency,
  }
}

function addToFrequency(target: FrequencyTotals, frequency: BillingFrequency, amount: number) {
  if (frequency === 'monthly') target.monthlyMinor += amount
  else if (frequency === 'quarterly') target.quarterlyMinor += amount
  else if (frequency === 'annually') target.annuallyMinor += amount
  else target.oneTimeMinor += amount
}

export function calculatePricing(pricing: PricingState): PricingTotals {
  if (pricing.mode === 'packages') {
    const selected =
      pricing.packages.find((pkg) => pkg.id === pricing.selectedPackageId) ??
      pricing.packages.find((pkg) => pkg.recommended) ??
      pricing.packages[0] ??
      null
    const value = selected ? Math.max(0, clampMinor(selected.priceMinor)) : 0
    return {
      lines: [],
      required: { ...EMPTY_FREQ, oneTimeMinor: value },
      optional: { ...EMPTY_FREQ },
      requiredSubtotalMinor: value,
      requiredDiscountMinor: 0,
      requiredTaxMinor: 0,
      requiredTotalMinor: value,
      optionalTotalMinor: 0,
      proposalValueMinor: value,
      packageMode: true,
      selectedPackage: selected,
    }
  }

  const lines = pricing.items.map(calculateLine)
  const required: FrequencyTotals = { ...EMPTY_FREQ }
  const optional: FrequencyTotals = { ...EMPTY_FREQ }
  let requiredSubtotalMinor = 0
  let requiredDiscountMinor = 0
  let requiredTaxMinor = 0
  let requiredTotalMinor = 0
  let optionalTotalMinor = 0

  for (const line of lines) {
    if (line.optional) {
      addToFrequency(optional, line.frequency, line.totalMinor)
      optionalTotalMinor += line.totalMinor
    } else {
      addToFrequency(required, line.frequency, line.totalMinor)
      requiredSubtotalMinor += line.grossMinor
      requiredDiscountMinor += line.discountMinor
      requiredTaxMinor += line.taxMinor
      requiredTotalMinor += line.totalMinor
    }
  }

  const proposalValueMinor =
    required.oneTimeMinor > 0
      ? required.oneTimeMinor
      : addMinor(required.monthlyMinor, required.quarterlyMinor, required.annuallyMinor)

  return {
    lines,
    required,
    optional,
    requiredSubtotalMinor,
    requiredDiscountMinor,
    requiredTaxMinor,
    requiredTotalMinor,
    optionalTotalMinor,
    proposalValueMinor,
    packageMode: false,
    selectedPackage: null,
  }
}

export function frequencyLabel(frequency: BillingFrequency): string {
  if (frequency === 'monthly') return 'Monthly'
  if (frequency === 'quarterly') return 'Quarterly'
  if (frequency === 'annually') return 'Annually'
  return 'One-time'
}

export function hasRecurring(totals: FrequencyTotals): boolean {
  return totals.monthlyMinor > 0 || totals.quarterlyMinor > 0 || totals.annuallyMinor > 0
}
