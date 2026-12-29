const brlFormatter = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
})

const monthFormatter = new Intl.DateTimeFormat('pt-BR', {
  month: 'long',
  year: 'numeric',
})

const shortMonthFormatter = new Intl.DateTimeFormat('pt-BR', {
  month: 'short',
  year: '2-digit',
})

const shortMonthOnlyFormatter = new Intl.DateTimeFormat('pt-BR', {
  month: 'short',
})

export function formatCurrency(value: number): string {
  return brlFormatter.format(value)
}

export function formatPercent(value: number): string {
  return `${value.toFixed(1).replace('.', ',')}%`
}

export function formatMonthTitle(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number)
  const formatted = monthFormatter.format(new Date(y, m - 1, 1))
  return formatted.charAt(0).toUpperCase() + formatted.slice(1)
}

export function formatShortMonthLabel(monthKey: string, includeYear = true): string {
  const [y, m] = monthKey.split('-').map(Number)
  const d = new Date(y, m - 1, 1)
  const raw = includeYear ? shortMonthFormatter.format(d) : shortMonthOnlyFormatter.format(d)
  return raw.replace(/\./g, '').replace(' de ', '/')
}

export function parseCurrencyInput(raw: string): number {
  const cleaned = raw.replace(/[^\d,.-]/g, '').trim()
  if (!cleaned) return NaN
  // Handle Brazilian comma decimal separator
  if (cleaned.includes(',') && cleaned.includes('.')) {
    return Number(cleaned.replace(/\./g, '').replace(',', '.'))
  }
  if (cleaned.includes(',')) {
    return Number(cleaned.replace(',', '.'))
  }
  return Number(cleaned)
}
