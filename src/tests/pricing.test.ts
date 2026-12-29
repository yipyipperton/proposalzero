import { describe, expect, it } from 'vitest'
import { calculateLine, calculatePricing } from '../lib/pricing'
import { formatMinor, parseMajorInput, toMinor } from '../lib/money'
import { validatePayments } from '../lib/payments'
import type { LineItem, PricingState } from '../types/proposal'

function item(partial: Partial<LineItem> = {}): LineItem {
  return {
    id: partial.id ?? 'item',
    name: 'Item',
    description: '',
    quantity: 1,
    unitPriceMinor: 10000,
    discountType: 'none',
    discountValue: 0,
    taxRate: 0,
    frequency: 'one-time',
    optional: false,
    unitLabel: 'item',
    ...partial,
  }
}

function pricing(items: LineItem[]): PricingState {
  return {
    mode: 'items',
    items,
    packages: [],
    selectedPackageId: null,
    notes: '',
    taxInclusive: false,
    showOptionalSeparately: true,
  }
}

describe('pricing', () => {
  it('calculates quantity times unit price in minor units', () => {
    const line = calculateLine(item({ quantity: 2, unitPriceMinor: 15050 }))
    expect(line.grossMinor).toBe(30100)
    expect(line.totalMinor).toBe(30100)
  })

  it('applies percentage and fixed discounts', () => {
    expect(calculateLine(item({ discountType: 'percent', discountValue: 10 })).discountMinor).toBe(1000)
    expect(calculateLine(item({ discountType: 'fixed', discountValue: 2500 })).netMinor).toBe(7500)
  })

  it('calculates tax on the discounted net', () => {
    const line = calculateLine(item({ discountType: 'percent', discountValue: 10, taxRate: 10 }))
    expect(line.netMinor).toBe(9000)
    expect(line.taxMinor).toBe(900)
    expect(line.totalMinor).toBe(9900)
  })

  it('excludes optional items from the base total', () => {
    const totals = calculatePricing(pricing([
      item({ id: 'a', unitPriceMinor: 500000 }),
      item({ id: 'b', unitPriceMinor: 120000, optional: true }),
    ]))
    expect(totals.proposalValueMinor).toBe(500000)
    expect(totals.optionalTotalMinor).toBe(120000)
  })

  it('keeps recurring totals separate from one-time totals', () => {
    const totals = calculatePricing(pricing([
      item({ id: 'a', unitPriceMinor: 350000 }),
      item({ id: 'b', unitPriceMinor: 200000, frequency: 'monthly' }),
    ]))
    expect(totals.required.oneTimeMinor).toBe(350000)
    expect(totals.required.monthlyMinor).toBe(200000)
    expect(totals.proposalValueMinor).toBe(350000)
  })

  it('uses the recommended package as the proposal value', () => {
    const totals = calculatePricing({
      mode: 'packages',
      items: [],
      packages: [
        { id: 'a', name: 'Essential', description: '', features: [], priceMinor: 250000, recommended: false },
        { id: 'b', name: 'Professional', description: '', features: [], priceMinor: 500000, recommended: true },
      ],
      selectedPackageId: null,
      notes: '',
      taxInclusive: false,
      showOptionalSeparately: true,
    })
    expect(totals.proposalValueMinor).toBe(500000)
  })
})

describe('money', () => {
  it('formats currencies with the correct decimals', () => {
    expect(formatMinor(123456, 'USD')).toContain('1,234.56')
    expect(formatMinor(1500, 'JPY')).toContain('1,500')
    expect(toMinor(12.345, 'USD')).toBe(1235)
    expect(parseMajorInput('10.50', 'EUR')).toBe(1050)
    expect(parseMajorInput('nope', 'USD')).toBeNull()
  })
})

describe('payments', () => {
  it('calculates percentage payments from the proposal value', () => {
    const result = validatePayments({
      notes: '',
      items: [
        { id: '1', label: 'Deposit', kind: 'deposit', amountType: 'percent', percent: 50, amountMinor: 0, due: '', frequency: 'one-time' },
        { id: '2', label: 'Final', kind: 'final', amountType: 'percent', percent: 50, amountMinor: 0, due: '', frequency: 'one-time' },
      ],
    }, 100000)
    expect(result.resolved[0].amountMinor).toBe(50000)
    expect(result.percentBalanced).toBe(true)
  })

  it('flags percentage schedules that do not total 100', () => {
    const result = validatePayments({
      notes: '',
      items: [
        { id: '1', label: 'Deposit', kind: 'deposit', amountType: 'percent', percent: 40, amountMinor: 0, due: '', frequency: 'one-time' },
      ],
    }, 100000)
    expect(result.percentBalanced).toBe(false)
    expect(result.message).toMatch(/100%/)
  })
})
