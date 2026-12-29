import { useMemo, useState } from 'react'
import { ArrowDown, ArrowUp, ChevronLeft } from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { BarRangeOption, Categoria, Lancamento, TipoLancamento } from '../types/finance'
import { monthKeyFromIso, shiftMonthKey, todayIso } from '../utils/dates'
import {
  formatCurrency,
  formatMonthTitle,
  formatPercent,
  formatShortMonthLabel,
} from '../utils/format'
import { CustomMonthPicker } from './ui/CustomMonthPicker'
import { CustomSelect } from './ui/CustomSelect'

interface AnalyticsViewProps {
  lancamentos: Lancamento[]
  categorias: Categoria[]
  onBack?: () => void
}

const FALLBACK_COLORS = [
  '#123524',
  '#2d6a4f',
  '#529471',
  '#84b898',
  '#b6d7c1',
  '#d4f97a',
]

const BAR_RANGE_OPTIONS: { value: BarRangeOption; label: string }[] = [
  { value: '3m', label: 'Últimos 3 meses' },
  { value: '6m', label: 'Últimos 6 meses' },
  { value: '12m', label: 'Últimos 12 meses' },
  { value: '2027', label: '2027' },
  { value: '2026', label: '2026' },
]

export function AnalyticsView({ lancamentos, categorias, onBack }: AnalyticsViewProps) {
  const currentMonthKey = useMemo(() => monthKeyFromIso(todayIso()), [])
  const [selectedMonth, setSelectedMonth] = useState<string>(currentMonthKey)
  const [selectedType, setSelectedType] = useState<TipoLancamento>('gasto')
  const [barRange, setBarRange] = useState<BarRangeOption>('12m')

  const confirmed = useMemo(
    () => lancamentos.filter((l) => l.status === 'confirmado'),
    [lancamentos],
  )

  const prevMonthKey = useMemo(() => shiftMonthKey(selectedMonth, -1), [selectedMonth])

  // Totals for selected month vs previous month
  const summary = useMemo(() => {
    let curTotal = 0
    let prevTotal = 0
    let curIncome = 0
    let curExpenses = 0

    for (const l of confirmed) {
      const mk = monthKeyFromIso(l.data_lancamento)
      if (mk === selectedMonth) {
        if (l.tipo === 'entrada') curIncome += l.valor
        else curExpenses += l.valor
        if (l.tipo === selectedType) curTotal += l.valor
      } else if (mk === prevMonthKey && l.tipo === selectedType) {
        prevTotal += l.valor
      }
    }

    const diff = curTotal - prevTotal
    const pctChange = prevTotal > 0 ? (Math.abs(diff) / prevTotal) * 100 : null
    // Good when spending decreases OR income increases
    const isPositiveTrend =
      selectedType === 'gasto' ? diff <= 0 : diff >= 0

    return {
      curTotal,
      prevTotal,
      curIncome,
      curExpenses,
      diff,
      pctChange,
      isPositiveTrend,
    }
  }, [confirmed, selectedMonth, prevMonthKey, selectedType])

  // Category breakdown for selected month + type
  const categoryBreakdown = useMemo(() => {
    const catMap = new Map(categorias.map((c) => [c.id, c]))
    const totals = new Map<string, number>()

    for (const l of confirmed) {
      if (l.tipo !== selectedType) continue
      if (monthKeyFromIso(l.data_lancamento) !== selectedMonth) continue
      totals.set(l.categoria_id, (totals.get(l.categoria_id) ?? 0) + l.valor)
    }

    const grandTotal = Array.from(totals.values()).reduce((a, b) => a + b, 0)

    return Array.from(totals.entries())
      .map(([catId, valor], idx) => {
        const cat = catMap.get(catId)
        return {
          id: catId,
          nome: cat?.nome ?? 'Sem categoria',
          valor,
          percent: grandTotal > 0 ? (valor / grandTotal) * 100 : 0,
          cor: cat?.cor || FALLBACK_COLORS[idx % FALLBACK_COLORS.length],
        }
      })
      .sort((a, b) => b.valor - a.valor)
  }, [confirmed, categorias, selectedMonth, selectedType])

  // Evolution bar chart data
  const barData = useMemo(() => {
    let months: string[] = []
    let includeYear = true

    if (barRange === '2026' || barRange === '2027') {
      includeYear = false
      months = Array.from({ length: 12 }, (_, i) => `${barRange}-${String(i + 1).padStart(2, '0')}`)
    } else {
      const count = barRange === '3m' ? 3 : barRange === '6m' ? 6 : 12
      months = Array.from({ length: count }, (_, i) =>
        shiftMonthKey(currentMonthKey, i - (count - 1)),
      )
    }

    const bucket = new Map<string, { ganhos: number; gastos: number }>()
    for (const m of months) {
      bucket.set(m, { ganhos: 0, gastos: 0 })
    }

    for (const l of confirmed) {
      const mk = monthKeyFromIso(l.data_lancamento)
      const entry = bucket.get(mk)
      if (!entry) continue
      if (l.tipo === 'entrada') entry.ganhos += l.valor
      else entry.gastos += l.valor
    }

    return months.map((m) => {
      const vals = bucket.get(m) ?? { ganhos: 0, gastos: 0 }
      return {
        monthKey: m,
        label: formatShortMonthLabel(m, includeYear),
        ganhos: Number(vals.ganhos.toFixed(2)),
        gastos: Number(vals.gastos.toFixed(2)),
      }
    })
  }, [confirmed, barRange, currentMonthKey])

  const prevMonthName = useMemo(() => {
    const title = formatMonthTitle(prevMonthKey)
    return title.split(' ')[0].toLowerCase()
  }, [prevMonthKey])

  return (
    <div className="space-y-5 px-4 pt-5 md:px-0 md:pt-0">
      {/* Header matching Analytics screenshot */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#123524] shadow-xs transition hover:bg-[#e9efe8] md:hidden cursor-pointer"
              aria-label="Voltar"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
          )}
          <div>
            <h2 className="text-xl font-bold tracking-tight text-[#123524] md:text-2xl">
              Analytics
            </h2>
            <p className="hidden md:block text-xs text-[#6e8d77]">
              Comparativos mensais e distribuição por categoria
            </p>
          </div>
        </div>
      </div>

      {/* Desktop 12-col layout: KPI + Filters on left, Bigger Picture on right */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Hero KPI + Controls (5 cols on desktop) */}
        <div className="space-y-4 lg:col-span-5">
          <section className="rounded-[24px] border border-[#e0e8df] bg-white p-5 shadow-[0_4px_20px_rgba(18,53,36,0.04)]">
            <p className="text-[11px] font-bold tracking-wider text-[#6e8d77] uppercase">
              {selectedType === 'gasto' ? 'Total de gastos' : 'Total de ganhos'}
            </p>
            <div className="mt-1.5 text-3xl font-semibold tabular-nums tracking-tight text-[#123524] md:text-4xl transition-all">
              {formatCurrency(summary.curTotal)}
            </div>

            {/* Comparison with previous month */}
            <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs font-semibold">
              {summary.prevTotal === 0 && summary.curTotal === 0 ? (
                <span className="text-[#7c9484]">Sem movimentação vs. {prevMonthName}</span>
              ) : (
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 ${
                    summary.isPositiveTrend
                      ? 'bg-[#e9f7c9] text-[#1a5938]'
                      : 'bg-rose-50 text-rose-700'
                  }`}
                >
                  {summary.diff <= 0 ? (
                    <ArrowDown className="h-3.5 w-3.5" />
                  ) : (
                    <ArrowUp className="h-3.5 w-3.5" />
                  )}
                  <span>
                    {formatCurrency(Math.abs(summary.diff))}
                    {summary.pctChange !== null ? ` (${formatPercent(summary.pctChange)})` : ''} vs.{' '}
                    {prevMonthName}
                  </span>
                </span>
              )}
            </div>

            {/* Month picker */}
            <div className="mt-4">
              <CustomMonthPicker
                value={selectedMonth}
                onChange={setSelectedMonth}
                variant="pill"
              />
            </div>

            {/* Segmented Gastos | Ganhos */}
            <div className="mt-3 grid grid-cols-2 rounded-full bg-[#e6ede5] p-1">
              {(
                [
                  { key: 'gasto', label: 'Gastos' },
                  { key: 'entrada', label: 'Ganhos' },
                ] as const
              ).map(({ key, label }) => {
                const active = selectedType === key
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setSelectedType(key)}
                    className={`rounded-full py-2 text-xs font-bold transition duration-200 cursor-pointer ${
                      active
                        ? 'bg-white text-[#123524] shadow-[0_2px_8px_rgba(18,53,36,0.08)]'
                        : 'text-[#5b7563] hover:text-[#123524]'
                    }`}
                  >
                    {label}
                  </button>
                )
              })}
            </div>
          </section>

          {/* Compact category breakdown card on desktop left column (matches bottom of screenshot) */}
          <section className="rounded-[24px] border border-[#e0e8df] bg-white p-5 shadow-[0_4px_20px_rgba(18,53,36,0.04)]">
            <div className="flex items-center justify-between gap-2 mb-3">
              <h3 className="text-sm font-bold text-[#123524]">
                {selectedType === 'gasto' ? 'Gastos por categoria' : 'Ganhos por categoria'}
              </h3>
              <span className="text-xs font-semibold tabular-nums text-[#5b7563]">
                {formatCurrency(summary.curTotal)}
              </span>
            </div>

            {categoryBreakdown.length === 0 ? (
              <p className="py-6 text-center text-xs text-[#6e8d77]">
                Nenhum registro confirmado em {formatMonthTitle(selectedMonth)}.
              </p>
            ) : (
              <div className="space-y-4">
                {/* Stacked segmented horizontal bar inspired by screenshot */}
                <div className="flex h-3 w-full overflow-hidden rounded-full bg-[#e9efe8] animate-grow-bar">
                  {categoryBreakdown.map((cat) => (
                    <div
                      key={cat.id}
                      style={{
                        width: `${Math.max(cat.percent, 2)}%`,
                        backgroundColor: cat.cor,
                      }}
                      className="h-full transition-all duration-500 first:rounded-l-full last:rounded-r-full"
                      title={`${cat.nome}: ${formatPercent(cat.percent)}`}
                    />
                  ))}
                </div>

                {/* Top categories cards */}
                <div className="space-y-2">
                  {categoryBreakdown.map((cat, idx) => (
                    <div
                      key={cat.id}
                      className="flex items-center justify-between gap-3 rounded-2xl bg-[#f3f7f2] px-3.5 py-2.5 transition hover:bg-[#e9f1e7]"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="h-3 w-3 shrink-0 rounded-full"
                          style={{ backgroundColor: cat.cor }}
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="truncate text-xs font-bold text-[#123524]">
                              {cat.nome}
                            </span>
                            {idx === 0 && (
                              <span className="rounded-full bg-[#d4f97a] px-2 py-0.5 text-[9px] font-bold text-[#123524]">
                                Maior
                              </span>
                            )}
                          </div>
                          <span className="text-[11px] font-medium text-[#6e8d77]">
                            {formatPercent(cat.percent)}
                          </span>
                        </div>
                      </div>
                      <span className="shrink-0 text-xs font-bold tabular-nums text-[#123524]">
                        {formatCurrency(cat.valor)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        </div>

        {/* "Visão geral" / The bigger picture (7 cols on desktop) */}
        <section className="rounded-[24px] border border-[#dce6db] bg-gradient-to-b from-[#edf3ec] to-[#dfe8de] p-5 shadow-[0_4px_20px_rgba(18,53,36,0.05)] lg:col-span-7 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-[#123524]">Visão geral</h3>
              <p className="text-xs text-[#5b7563]">Evolução de ganhos e gastos</p>
            </div>
            <CustomSelect
              value={barRange}
              onChange={(v) => setBarRange(v as BarRangeOption)}
              options={BAR_RANGE_OPTIONS}
              variant="compact"
              className="w-44"
              ariaLabel="Período do gráfico de evolução"
            />
          </div>

          {/* Highlight pill like "Week 1 · Expenses $912" */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-white/75 px-4 py-2.5 text-xs font-semibold text-[#123524] backdrop-blur-xs">
            <span>{formatMonthTitle(selectedMonth)}</span>
            <span className="tabular-nums text-[#3f5f4b]">
              Ganhos <strong className="text-[#123524]">{formatCurrency(summary.curIncome)}</strong> · Gastos{' '}
              <strong className="text-[#123524]">{formatCurrency(summary.curExpenses)}</strong>
            </span>
          </div>

          <div className="mt-5 h-72 flex-1 min-h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barData} margin={{ top: 10, right: 6, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#cddacb" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: '#3f5f4b', fontWeight: 600 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#5b7563' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v: number) =>
                    v >= 1000 ? `${(v / 1000).toFixed(v % 1000 === 0 ? 0 : 1)}k` : String(v)
                  }
                />
                <Tooltip
                  cursor={{ fill: 'rgba(18,53,36,0.06)', radius: 8 }}
                  formatter={(value: number, name: string) => [
                    formatCurrency(value),
                    name === 'ganhos' ? 'Ganhos' : 'Gastos',
                  ]}
                  contentStyle={{
                    borderRadius: '14px',
                    border: '1px solid #d5e2d3',
                    boxShadow: '0 8px 24px rgba(18,53,36,0.12)',
                    fontSize: '12px',
                  }}
                />
                <Bar
                  dataKey="ganhos"
                  name="ganhos"
                  fill="#123524"
                  radius={[8, 8, 4, 4]}
                  maxBarSize={26}
                  animationDuration={550}
                />
                <Bar
                  dataKey="gastos"
                  name="gastos"
                  fill="#5d9475"
                  radius={[8, 8, 4, 4]}
                  maxBarSize={26}
                  animationDuration={650}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Bottom legend bar matching screenshot */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white/80 px-4 py-2.5 text-xs font-semibold text-[#123524]">
            <span className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#123524]" />
              Ganhos: <span className="tabular-nums">{formatCurrency(summary.curIncome)}</span>
            </span>
            <span className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#5d9475]" />
              Gastos: <span className="tabular-nums">{formatCurrency(summary.curExpenses)}</span>
            </span>
          </div>
        </section>
      </div>
    </div>
  )
}
