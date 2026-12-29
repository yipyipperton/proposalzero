import type { PaymentItem, PaymentSchedule } from '../types/proposal'
import { clampMinor, percentOf } from './money'

export interface ResolvedPayment {
  item: PaymentItem
  amountMinor: number
}

export interface PaymentValidation {
  resolved: ResolvedPayment[]
  percentTotal: number
  fixedTotalMinor: number
  scheduledTotalMinor: number
  percentItemsPresent: boolean
  percentBalanced: boolean
  message: string | null
}

export function resolvePaymentAmount(item: PaymentItem, proposalValueMinor: number): number {
  if (item.amountType === 'percent') {
    return percentOf(Math.max(0, proposalValueMinor), item.percent)
  }
  return Math.max(0, clampMinor(item.amountMinor))
}

export function validatePayments(
  schedule: PaymentSchedule,
  proposalValueMinor: number,
): PaymentValidation {
  const resolved = schedule.items.map((item) => ({
    item,
    amountMinor: resolvePaymentAmount(item, proposalValueMinor),
  }))
  const percentItems = schedule.items.filter((item) => item.amountType === 'percent')
  const percentTotal = percentItems.reduce((sum, item) => sum + (Number.isFinite(item.percent) ? item.percent : 0), 0)
  const fixedTotalMinor = schedule.items
    .filter((item) => item.amountType === 'fixed')
    .reduce((sum, item) => sum + Math.max(0, clampMinor(item.amountMinor)), 0)
  const scheduledTotalMinor = resolved.reduce((sum, row) => sum + row.amountMinor, 0)
  const percentItemsPresent = percentItems.length > 0
  const roundedPercent = Math.round(percentTotal * 100) / 100
  const percentBalanced = !percentItemsPresent || Math.abs(roundedPercent - 100) < 0.001
  let message: string | null = null
  if (percentItemsPresent && !percentBalanced) {
    message = `Percentage payments currently total ${roundedPercent}%. They should total 100%.`
  }
  return {
    resolved,
    percentTotal: roundedPercent,
    fixedTotalMinor,
    scheduledTotalMinor,
    percentItemsPresent,
    percentBalanced,
    message,
  }
}
