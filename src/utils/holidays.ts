/**
 * Brazilian mandatory national holidays ONLY (Carnaval and Corpus Christi excluded,
 * per user specification).
 *
 * Includes:
 * - 01/01 Confraternização Universal
 * - Sexta-feira Santa (Good Friday = Easter Sunday - 2 days)
 * - 21/04 Tiradentes
 * - 01/05 Dia do Trabalho
 * - 07/09 Independência do Brasil
 * - 12/10 Nossa Senhora Aparecida
 * - 02/11 Finados
 * - 15/11 Proclamação da República
 * - 20/11 Dia da Consciência Negra (Lei 14.759/2023)
 * - 25/12 Natal
 */

function pad2(n: number): string {
  return String(n).padStart(2, '0')
}

export function formatIsoDate(year: number, month1Based: number, day: number): string {
  return `${year}-${pad2(month1Based)}-${pad2(day)}`
}

/**
 * Meeus/Jones/Butcher Gregorian algorithm for Easter Sunday.
 */
export function getEasterSunday(year: number): Date {
  const a = year % 19
  const b = Math.floor(year / 100)
  const c = year % 100
  const d = Math.floor(b / 4)
  const e = b % 4
  const f = Math.floor((b + 8) / 25)
  const g = Math.floor((b - f + 1) / 3)
  const h = (19 * a + b - d - g + 15) % 30
  const i = Math.floor(c / 4)
  const k = c % 4
  const l = (32 + 2 * e + 2 * i - h - k) % 7
  const m = Math.floor((a + 11 * h + 22 * l) / 451)
  const month = Math.floor((h + l - 7 * m + 114) / 31)
  const day = ((h + l - 7 * m + 114) % 31) + 1
  return new Date(year, month - 1, day)
}

export function getNationalHolidays(year: number): Set<string> {
  const holidays = new Set<string>([
    formatIsoDate(year, 1, 1),   // Confraternização Universal
    formatIsoDate(year, 4, 21),  // Tiradentes
    formatIsoDate(year, 5, 1),   // Dia do Trabalho
    formatIsoDate(year, 9, 7),   // Independência do Brasil
    formatIsoDate(year, 10, 12), // Nossa Senhora Aparecida
    formatIsoDate(year, 11, 2),  // Finados
    formatIsoDate(year, 11, 15), // Proclamação da República
    formatIsoDate(year, 11, 20), // Dia da Consciência Negra (Lei 14.759/2023)
    formatIsoDate(year, 12, 25), // Natal
  ])

  // Sexta-feira Santa (Good Friday)
  const easter = getEasterSunday(year)
  const goodFriday = new Date(easter.getFullYear(), easter.getMonth(), easter.getDate() - 2)
  holidays.add(formatIsoDate(goodFriday.getFullYear(), goodFriday.getMonth() + 1, goodFriday.getDate()))

  return holidays
}

/**
 * Counts Monday through Saturday as business days for payment (Saturday INCLUDED),
 * skipping ONLY Sundays and mandatory Brazilian national holidays.
 */
export function getFifthBusinessDay(year: number, month1Based: number): string {
  const holidays = getNationalHolidays(year)
  let count = 0
  const daysInMonth = new Date(year, month1Based, 0).getDate()

  for (let day = 1; day <= daysInMonth; day++) {
    const date = new Date(year, month1Based - 1, day)
    const dayOfWeek = date.getDay() // 0 = Sunday, 6 = Saturday
    if (dayOfWeek === 0) continue

    const iso = formatIsoDate(year, month1Based, day)
    if (holidays.has(iso)) continue

    count++
    if (count === 5) {
      return iso
    }
  }

  // Fallback (unreachable for any real Gregorian month)
  return formatIsoDate(year, month1Based, 5)
}
