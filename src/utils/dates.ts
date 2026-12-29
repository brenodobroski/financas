import { FrequenciaFixo } from '../types/finance'
import { formatIsoDate, getFifthBusinessDay } from './holidays'

export function todayIso(): string {
  const now = new Date()
  return formatIsoDate(now.getFullYear(), now.getMonth() + 1, now.getDate())
}

export function parseIsoDate(iso: string): { year: number; month: number; day: number } {
  const [y, m, d] = iso.split('-').map(Number)
  return { year: y, month: m, day: d }
}

export function isoToLocalDate(iso: string): Date {
  const { year, month, day } = parseIsoDate(iso)
  return new Date(year, month - 1, day)
}

export function dateToIso(date: Date): string {
  return formatIsoDate(date.getFullYear(), date.getMonth() + 1, date.getDate())
}

export function addDaysIso(iso: string, days: number): string {
  const d = isoToLocalDate(iso)
  d.setDate(d.getDate() + days)
  return dateToIso(d)
}

export function daysInMonth(year: number, month1Based: number): number {
  return new Date(year, month1Based, 0).getDate()
}

export function addMonthsWithAnchor(
  referenceIso: string,
  anchorIso: string,
  monthsToAdd = 1,
): string {
  const ref = parseIsoDate(referenceIso)
  const anchor = parseIsoDate(anchorIso)

  const totalMonths = (ref.year * 12 + (ref.month - 1)) + monthsToAdd
  const targetYear = Math.floor(totalMonths / 12)
  const targetMonth = (totalMonths % 12) + 1
  const maxDay = daysInMonth(targetYear, targetMonth)
  const targetDay = Math.min(anchor.day, maxDay)

  return formatIsoDate(targetYear, targetMonth, targetDay)
}

/**
 * Computes the next occurrence date for a fixed entry when confirmed.
 * Uses data_base as anchor for mensal and semanal so postponing a single occurrence
 * doesn't shift future months/weeks unless the user explicitly checks the box.
 */
export function calculateNextOccurrence(
  currentIso: string,
  baseIso: string | null | undefined,
  frequencia: FrequenciaFixo,
): { nextDate: string; nextBase: string } {
  const anchor = baseIso || currentIso

  switch (frequencia) {
    case 'diario': {
      const next = addDaysIso(currentIso, 1)
      return { nextDate: next, nextBase: next }
    }
    case 'semanal': {
      // Preserve the anchor day of week (0..6) on the week after currentIso
      const currentDate = isoToLocalDate(currentIso)
      const anchorDate = isoToLocalDate(anchor)
      const anchorDow = anchorDate.getDay()
      const currentDow = currentDate.getDay()
      let diff = anchorDow - currentDow
      if (diff <= 0) diff += 7
      // Always advance to the next week cycle based on anchor
      const next = dateToIso(new Date(currentDate.getFullYear(), currentDate.getMonth(), currentDate.getDate() + diff))
      return { nextDate: next, nextBase: anchor }
    }
    case 'mensal': {
      const next = addMonthsWithAnchor(currentIso, anchor, 1)
      return { nextDate: next, nextBase: anchor }
    }
    case 'quinto_dia_util': {
      const ref = parseIsoDate(currentIso)
      const totalMonths = (ref.year * 12 + (ref.month - 1)) + 1
      const targetYear = Math.floor(totalMonths / 12)
      const targetMonth = (totalMonths % 12) + 1
      const next = getFifthBusinessDay(targetYear, targetMonth)
      return { nextDate: next, nextBase: next }
    }
  }
}

export function monthKeyFromIso(iso: string): string {
  return iso.slice(0, 7) // YYYY-MM
}

export function shiftMonthKey(monthKey: string, delta: number): string {
  const [y, m] = monthKey.split('-').map(Number)
  const total = y * 12 + (m - 1) + delta
  const newY = Math.floor(total / 12)
  const newM = (total % 12) + 1
  return `${newY}-${String(newM).padStart(2, '0')}`
}

export function formatDateBR(iso: string): string {
  const { year, month, day } = parseIsoDate(iso)
  return `${String(day).padStart(2, '0')}/${String(month).padStart(2, '0')}/${year}`
}
