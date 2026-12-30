import { useMemo, useState } from 'react'
import {
  ArrowDown,
  ArrowLeftRight,
  ArrowUp,
  BarChart3,
  CalendarRange,
  ChevronLeft,
  ChevronRight,
  Minus,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Categoria, Lancamento, TipoLancamento } from '../types/finance'
import { CategoryIcon } from '../utils/categoryIcons'
import {
  addDaysIso,
  daysInMonth,
  formatDateBR,
  monthKeyFromIso,
  parseIsoDate,
  shiftMonthKey,
  todayIso,
} from '../utils/dates'
import {
  formatCurrency,
  formatMonthTitle,
  formatPercent,
  formatShortMonthLabel,
} from '../utils/format'
import { CustomDatePicker } from './ui/CustomDatePicker'
import { CustomMonthPicker } from './ui/CustomMonthPicker'
import { CustomSelect } from './ui/CustomSelect'

type AnalyticsSubTab = 'periodo' | 'comparativo' | 'visao_geral'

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
  '#65a30d',
]

const WARM_COLORS = new Set([
  '#ea580c',
  '#c2410c',
  '#d97706',
  '#ca8a04',
  '#dc2626',
  '#e11d48',
  '#b91c1c',
])

export function AnalyticsView({ lancamentos, categorias, onBack }: AnalyticsViewProps) {
  const today = useMemo(() => todayIso(), [])
  const currentMonthKey = useMemo(() => monthKeyFromIso(today), [today])
  const currentYear = today.slice(0, 4)

  const [subTab, setSubTab] = useState<AnalyticsSubTab>('periodo')

  // Sub-aba 1: Período (data inicial até data final)
  const [startDate, setStartDate] = useState<string>(`${currentMonthKey}-01`)
  const [endDate, setEndDate] = useState<string>(today)
  const [periodType, setPeriodType] = useState<TipoLancamento>('gasto')

  // Sub-aba 2: Comparativo (dois meses lado a lado)
  const [monthA, setMonthA] = useState<string>(() => shiftMonthKey(currentMonthKey, -1))
  const [monthB, setMonthB] = useState<string>(currentMonthKey)
  const [compareType, setCompareType] = useState<TipoLancamento>('gasto')

  // Sub-aba 3: Visão geral (gráfico anual com filtro de tipo + categoria + média tracejada)
  const [overviewType, setOverviewType] = useState<TipoLancamento>('gasto')
  const [overviewCategoryId, setOverviewCategoryId] = useState<string>('todas')
  const [overviewPeriod, setOverviewPeriod] = useState<string>(currentYear)

  const confirmed = useMemo(
    () => lancamentos.filter((l) => l.status === 'confirmado'),
    [lancamentos],
  )

  const catMap = useMemo(() => new Map(categorias.map((c) => [c.id, c])), [categorias])

  // ==== Handlers do Período ====
  function handleStartDateChange(next: string) {
    setStartDate(next)
    if (next > endDate) setEndDate(next)
  }

  function handleEndDateChange(next: string) {
    setEndDate(next)
    if (next < startDate) setStartDate(next)
  }

  function applyQuickRange(preset: 'mes' | 'mes_passado' | '30d' | 'ano') {
    if (preset === 'mes') {
      setStartDate(`${currentMonthKey}-01`)
      setEndDate(today)
    } else if (preset === 'mes_passado') {
      const prevMk = shiftMonthKey(currentMonthKey, -1)
      const { year, month } = parseIsoDate(`${prevMk}-01`)
      const lastDay = String(daysInMonth(year, month)).padStart(2, '0')
      setStartDate(`${prevMk}-01`)
      setEndDate(`${prevMk}-${lastDay}`)
    } else if (preset === '30d') {
      setStartDate(addDaysIso(today, -29))
      setEndDate(today)
    } else {
      setStartDate(`${currentYear}-01-01`)
      setEndDate(today)
    }
  }

  // ==== Dados da sub-aba Período ====
  const periodStats = useMemo(() => {
    let income = 0
    let expenses = 0
    let txCount = 0
    const totals = new Map<string, number>()

    for (const l of confirmed) {
      if (l.data_lancamento < startDate || l.data_lancamento > endDate) continue
      txCount += 1
      if (l.tipo === 'entrada') income += l.valor
      else expenses += l.valor

      if (l.tipo === periodType) {
        totals.set(l.categoria_id, (totals.get(l.categoria_id) ?? 0) + l.valor)
      }
    }

    const totalSelected = periodType === 'entrada' ? income : expenses
    const balance = income - expenses

    const breakdown = Array.from(totals.entries())
      .map(([catId, valor], idx) => {
        const cat = catMap.get(catId)
        return {
          id: catId,
          nome: cat?.nome ?? 'Sem categoria',
          valor,
          percent: totalSelected > 0 ? (valor / totalSelected) * 100 : 0,
          cor: cat?.cor || FALLBACK_COLORS[idx % FALLBACK_COLORS.length],
          icone: cat?.icone ?? null,
        }
      })
      .sort((a, b) => b.valor - a.valor)

    return { income, expenses, balance, totalSelected, txCount, breakdown }
  }, [confirmed, startDate, endDate, periodType, catMap])

  // ==== Dados da sub-aba Comparativo ====
  const compareStats = useMemo(() => {
    let totalA = 0
    let totalB = 0
    const mapA = new Map<string, number>()
    const mapB = new Map<string, number>()

    for (const l of confirmed) {
      if (l.tipo !== compareType) continue
      const mk = monthKeyFromIso(l.data_lancamento)
      if (mk === monthA) {
        totalA += l.valor
        mapA.set(l.categoria_id, (mapA.get(l.categoria_id) ?? 0) + l.valor)
      }
      if (mk === monthB) {
        totalB += l.valor
        mapB.set(l.categoria_id, (mapB.get(l.categoria_id) ?? 0) + l.valor)
      }
    }

    const allCatIds = new Set<string>([...mapA.keys(), ...mapB.keys()])
    const rows = Array.from(allCatIds)
      .map((catId, idx) => {
        const cat = catMap.get(catId)
        const valA = mapA.get(catId) ?? 0
        const valB = mapB.get(catId) ?? 0
        const diff = valB - valA
        const isNew = valA === 0 && valB > 0
        const pctChange = valA > 0 ? ((valB - valA) / valA) * 100 : null
        const isGoodTrend = compareType === 'gasto' ? diff <= 0 : diff >= 0

        return {
          id: catId,
          nome: cat?.nome ?? 'Sem categoria',
          cor: cat?.cor || FALLBACK_COLORS[idx % FALLBACK_COLORS.length],
          icone: cat?.icone ?? null,
          valA: Number(valA.toFixed(2)),
          valB: Number(valB.toFixed(2)),
          diff: Number(diff.toFixed(2)),
          isNew,
          pctChange,
          isGoodTrend,
          maxVal: Math.max(valA, valB),
        }
      })
      .sort((a, b) => b.maxVal - a.maxVal)

    const totalDiff = totalB - totalA
    const totalIsNew = totalA === 0 && totalB > 0
    const totalPctChange = totalA > 0 ? ((totalB - totalA) / totalA) * 100 : null
    const totalIsGood = compareType === 'gasto' ? totalDiff <= 0 : totalDiff >= 0

    const chartData = rows.slice(0, 6).map((r) => ({
      name: r.nome.length > 12 ? `${r.nome.slice(0, 11)}…` : r.nome,
      fullName: r.nome,
      mesA: r.valA,
      mesB: r.valB,
    }))

    return {
      totalA,
      totalB,
      totalDiff,
      totalIsNew,
      totalPctChange,
      totalIsGood,
      rows,
      chartData,
    }
  }, [confirmed, compareType, monthA, monthB, catMap])

  // ==== Opções da sub-aba Visão geral ====
  const overviewPeriodOptions = useMemo(() => {
    const years = new Set<string>([currentYear, '2026', '2027'])
    for (const l of confirmed) {
      years.add(l.data_lancamento.slice(0, 4))
    }
    const sortedYears = Array.from(years).sort((a, b) => b.localeCompare(a))
    return [
      ...sortedYears.map((y) => ({ value: y, label: `Ano ${y}` })),
      { value: '12m', label: 'Últimos 12 meses' },
    ]
  }, [confirmed, currentYear])

  const overviewCategoryOptions = useMemo(() => {
    const catIdsWithData = new Set<string>()
    for (const l of confirmed) {
      if (l.tipo === overviewType) catIdsWithData.add(l.categoria_id)
    }

    const filtered = categorias
      .filter((c) => c.tipo === overviewType && (c.ativa || catIdsWithData.has(c.id)))
      .sort((a, b) => {
        if (a.ativa !== b.ativa) return a.ativa ? -1 : 1
        return a.nome.localeCompare(b.nome, 'pt-BR')
      })

    return [
      {
        value: 'todas',
        label: overviewType === 'gasto' ? 'Todas as categorias' : 'Todas as entradas',
      },
      ...filtered.map((c) => ({
        value: c.id,
        label: c.nome + (!c.ativa ? ' (arquivada)' : ''),
        color: c.cor,
        icon: c.icone ?? undefined,
      })),
    ]
  }, [categorias, confirmed, overviewType])

  // ==== Dados da sub-aba Visão geral ====
  const overviewStats = useMemo(() => {
    const isRolling = overviewPeriod === '12m'
    const months = isRolling
      ? Array.from({ length: 12 }, (_, i) => shiftMonthKey(currentMonthKey, i - 11))
      : Array.from(
          { length: 12 },
          (_, i) => `${overviewPeriod}-${String(i + 1).padStart(2, '0')}`,
        )

    const bucket = new Map<string, number>()
    for (const m of months) bucket.set(m, 0)

    for (const l of confirmed) {
      if (l.tipo !== overviewType) continue
      if (overviewCategoryId !== 'todas' && l.categoria_id !== overviewCategoryId) continue
      const mk = monthKeyFromIso(l.data_lancamento)
      if (!bucket.has(mk)) continue
      bucket.set(mk, (bucket.get(mk) ?? 0) + l.valor)
    }

    const data = months.map((m) => ({
      monthKey: m,
      label: formatShortMonthLabel(m, isRolling),
      fullLabel: formatMonthTitle(m),
      valor: Number((bucket.get(m) ?? 0).toFixed(2)),
    }))

    const total = data.reduce((sum, d) => sum + d.valor, 0)
    const nonZero = data.filter((d) => d.valor > 0)
    const average = nonZero.length > 0 ? total / nonZero.length : 0

    let highest: (typeof data)[number] | null = null
    let lowest: (typeof data)[number] | null = null
    for (const d of nonZero) {
      if (!highest || d.valor > highest.valor) highest = d
      if (!lowest || d.valor < lowest.valor) lowest = d
    }

    const selectedCat =
      overviewCategoryId !== 'todas' ? catMap.get(overviewCategoryId) ?? null : null
    const barColor =
      selectedCat?.cor || (overviewType === 'entrada' ? '#123524' : '#5d9475')
    const refLineColor = WARM_COLORS.has(barColor.toLowerCase()) ? '#123524' : '#d97706'

    return {
      data,
      total,
      average,
      monthsWithDataCount: nonZero.length,
      highest,
      lowest,
      selectedCat,
      barColor,
      refLineColor,
    }
  }, [confirmed, overviewPeriod, overviewType, overviewCategoryId, currentMonthKey, catMap])

  const monthALabel = useMemo(
    () => formatShortMonthLabel(monthA, true),
    [monthA],
  )
  const monthBLabel = useMemo(
    () => formatShortMonthLabel(monthB, true),
    [monthB],
  )

  return (
    <div className="space-y-5 px-4 pt-5 md:px-0 md:pt-0">
      {/* Header */}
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
              Acumulado por período, comparativo entre meses e evolução anual
            </p>
          </div>
        </div>
      </div>

      {/* Sub-tabs */}
      <div className="grid grid-cols-3 rounded-full bg-[#e6ede5] p-1">
        {(
          [
            { key: 'periodo', label: 'Período', icon: CalendarRange },
            { key: 'comparativo', label: 'Comparativo', icon: ArrowLeftRight },
            { key: 'visao_geral', label: 'Visão geral', icon: BarChart3 },
          ] as const
        ).map(({ key, label, icon: Icon }) => {
          const active = subTab === key
          return (
            <button
              key={key}
              type="button"
              onClick={() => setSubTab(key)}
              className={`flex items-center justify-center gap-1.5 rounded-full px-2 py-2.5 text-xs font-bold transition cursor-pointer ${
                active
                  ? 'bg-white text-[#123524] shadow-[0_2px_8px_rgba(18,53,36,0.08)]'
                  : 'text-[#5b7563] hover:text-[#123524]'
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{label}</span>
            </button>
          )
        })}
      </div>

      {/* ============ SUB-ABA 1: PERÍODO (DATA INICIAL → DATA FINAL) ============ */}
      {subTab === 'periodo' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <section className="space-y-4 lg:col-span-5">
            <div className="rounded-[24px] border border-[#e0e8df] bg-white p-5 shadow-[0_4px_20px_rgba(18,53,36,0.04)]">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-bold tracking-wider text-[#6e8d77] uppercase">
                  {periodType === 'gasto' ? 'Gastos acumulados' : 'Ganhos acumulados'}
                </p>
                <span className="text-[11px] font-semibold text-[#6e8d77]">
                  {periodStats.txCount}{' '}
                  {periodStats.txCount === 1 ? 'lançamento' : 'lançamentos'}
                </span>
              </div>
              <div className="mt-1.5 text-3xl font-semibold tabular-nums tracking-tight text-[#123524] md:text-4xl">
                {formatCurrency(periodStats.totalSelected)}
              </div>
              <p className="mt-1 text-xs font-medium text-[#6e8d77]">
                De <strong className="text-[#123524]">{formatDateBR(startDate)}</strong> até{' '}
                <strong className="text-[#123524]">{formatDateBR(endDate)}</strong>
              </p>

              {/* Resumo rápido de entradas, gastos e saldo */}
              <div className="mt-4 grid grid-cols-3 gap-2">
                <div className="rounded-2xl bg-[#f3f7f2] px-3 py-2">
                  <p className="text-[10px] font-semibold text-[#6e8d77]">Ganhos</p>
                  <p className="mt-0.5 text-xs font-bold tabular-nums text-[#1c7c4a]">
                    {formatCurrency(periodStats.income)}
                  </p>
                </div>
                <div className="rounded-2xl bg-[#f3f7f2] px-3 py-2">
                  <p className="text-[10px] font-semibold text-[#6e8d77]">Gastos</p>
                  <p className="mt-0.5 text-xs font-bold tabular-nums text-[#123524]">
                    {formatCurrency(periodStats.expenses)}
                  </p>
                </div>
                <div
                  className={`rounded-2xl px-3 py-2 ${
                    periodStats.balance >= 0 ? 'bg-[#eef9d5]' : 'bg-rose-50'
                  }`}
                >
                  <p
                    className={`text-[10px] font-semibold ${
                      periodStats.balance >= 0 ? 'text-[#3f5f4b]' : 'text-rose-700'
                    }`}
                  >
                    Saldo
                  </p>
                  <p
                    className={`mt-0.5 text-xs font-bold tabular-nums ${
                      periodStats.balance >= 0 ? 'text-[#123524]' : 'text-rose-700'
                    }`}
                  >
                    {formatCurrency(periodStats.balance)}
                  </p>
                </div>
              </div>

              {/* Seletores de data De / Até */}
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <span className="mb-1 block text-[11px] font-semibold text-[#5b7563]">
                    Data inicial
                  </span>
                  <CustomDatePicker
                    value={startDate}
                    onChange={handleStartDateChange}
                    variant="compact"
                  />
                </div>
                <div>
                  <span className="mb-1 block text-[11px] font-semibold text-[#5b7563]">
                    Data final
                  </span>
                  <CustomDatePicker
                    value={endDate}
                    onChange={handleEndDateChange}
                    variant="compact"
                  />
                </div>
              </div>

              {/* Atalhos rápidos */}
              <div className="mt-3 flex flex-wrap gap-1.5">
                {(
                  [
                    { key: 'mes', label: 'Este mês' },
                    { key: 'mes_passado', label: 'Mês passado' },
                    { key: '30d', label: '30 dias' },
                    { key: 'ano', label: 'Este ano' },
                  ] as const
                ).map((preset) => (
                  <button
                    key={preset.key}
                    type="button"
                    onClick={() => applyQuickRange(preset.key)}
                    className="rounded-full border border-[#dce6db] bg-[#f3f7f2] px-3 py-1 text-[11px] font-semibold text-[#3f5f4b] transition hover:bg-[#e5eee3] hover:text-[#123524] cursor-pointer"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              {/* Segmented Gastos | Ganhos */}
              <div className="mt-4 grid grid-cols-2 rounded-full bg-[#e6ede5] p-1">
                {(
                  [
                    { key: 'gasto', label: 'Gastos' },
                    { key: 'entrada', label: 'Ganhos' },
                  ] as const
                ).map(({ key, label }) => {
                  const active = periodType === key
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setPeriodType(key)}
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
            </div>
          </section>

          <section className="rounded-[24px] border border-[#e0e8df] bg-white p-5 shadow-[0_4px_20px_rgba(18,53,36,0.04)] lg:col-span-7">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div>
                <h3 className="text-sm font-bold text-[#123524]">
                  {periodType === 'gasto' ? 'Gastos por categoria' : 'Ganhos por categoria'}
                </h3>
                <p className="text-[11px] text-[#6e8d77]">
                  Toque em uma categoria para ver o gráfico anual dela
                </p>
              </div>
              <span className="text-xs font-bold tabular-nums text-[#123524]">
                {formatCurrency(periodStats.totalSelected)}
              </span>
            </div>

            {periodStats.breakdown.length === 0 ? (
              <p className="py-10 text-center text-xs text-[#6e8d77]">
                Nenhum lançamento confirmado entre {formatDateBR(startDate)} e{' '}
                {formatDateBR(endDate)}.
              </p>
            ) : (
              <div className="space-y-4">
                <div className="flex h-3.5 w-full overflow-hidden rounded-full bg-[#e9efe8]">
                  {periodStats.breakdown.map((cat) => (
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

                <div className="space-y-2">
                  {periodStats.breakdown.map((cat, idx) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        setOverviewType(periodType)
                        setOverviewCategoryId(cat.id)
                        setSubTab('visao_geral')
                      }}
                      className="flex w-full items-center justify-between gap-3 rounded-2xl bg-[#f3f7f2] px-3.5 py-2.5 text-left transition hover:bg-[#e9f1e7] cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white shadow-xs"
                          style={{ backgroundColor: cat.cor }}
                        >
                          <CategoryIcon name={cat.icone} className="h-4 w-4" />
                        </span>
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
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="text-xs font-bold tabular-nums text-[#123524]">
                          {formatCurrency(cat.valor)}
                        </span>
                        <ChevronRight className="h-4 w-4 text-[#8aa091]" />
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </section>
        </div>
      )}

      {/* ============ SUB-ABA 2: COMPARATIVO (2 MESES LADO A LADO) ============ */}
      {subTab === 'comparativo' && (
        <div className="space-y-5">
          <section className="rounded-[24px] border border-[#e0e8df] bg-white p-5 shadow-[0_4px_20px_rgba(18,53,36,0.04)] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-[#123524]">
                  Comparativo entre meses
                </h3>
                <p className="text-xs text-[#6e8d77]">
                  Escolha dois meses para ver a variação (%) de cada categoria
                </p>
              </div>
              <div className="grid grid-cols-2 rounded-full bg-[#e6ede5] p-1 w-48">
                {(
                  [
                    { key: 'gasto', label: 'Gastos' },
                    { key: 'entrada', label: 'Ganhos' },
                  ] as const
                ).map(({ key, label }) => {
                  const active = compareType === key
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setCompareType(key)}
                      className={`rounded-full py-1.5 text-xs font-bold transition cursor-pointer ${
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
            </div>

            {/* Dois meses lado a lado */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_auto_1fr] sm:items-end">
              <div>
                <span className="mb-1 block text-[11px] font-semibold text-[#5b7563]">
                  Mês A (referência)
                </span>
                <CustomMonthPicker value={monthA} onChange={setMonthA} variant="pill" />
              </div>
              <button
                type="button"
                onClick={() => {
                  setMonthA(monthB)
                  setMonthB(monthA)
                }}
                className="mx-auto flex h-10 w-10 items-center justify-center rounded-full border border-[#dce6db] bg-[#f3f7f2] text-[#123524] transition hover:bg-[#e5eee3] cursor-pointer"
                title="Inverter meses"
                aria-label="Inverter meses"
              >
                <ArrowLeftRight className="h-4 w-4" />
              </button>
              <div>
                <span className="mb-1 block text-[11px] font-semibold text-[#5b7563]">
                  Mês B (comparado)
                </span>
                <CustomMonthPicker value={monthB} onChange={setMonthB} variant="pill" />
              </div>
            </div>

            {/* Cards de resumo lado a lado */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-2xl bg-[#f3f7f2] px-4 py-3">
                <p className="text-[11px] font-semibold text-[#5b7563]">
                  {formatMonthTitle(monthA)}
                </p>
                <p className="mt-1 text-xl font-bold tabular-nums text-[#123524]">
                  {formatCurrency(compareStats.totalA)}
                </p>
              </div>
              <div className="rounded-2xl bg-[#f3f7f2] px-4 py-3">
                <p className="text-[11px] font-semibold text-[#5b7563]">
                  {formatMonthTitle(monthB)}
                </p>
                <p className="mt-1 text-xl font-bold tabular-nums text-[#123524]">
                  {formatCurrency(compareStats.totalB)}
                </p>
              </div>
              <div
                className={`rounded-2xl px-4 py-3 ${
                  compareStats.totalDiff === 0
                    ? 'bg-[#f3f7f2]'
                    : compareStats.totalIsGood
                      ? 'bg-[#eef9d5]'
                      : 'bg-rose-50'
                }`}
              >
                <p className="text-[11px] font-semibold text-[#5b7563]">
                  Variação (B vs A)
                </p>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <span
                    className={`text-xl font-bold tabular-nums ${
                      compareStats.totalDiff === 0
                        ? 'text-[#123524]'
                        : compareStats.totalIsGood
                          ? 'text-[#1a5938]'
                          : 'text-rose-700'
                    }`}
                  >
                    {compareStats.totalDiff > 0 ? '+' : ''}
                    {formatCurrency(compareStats.totalDiff)}
                  </span>
                  <span
                    className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[11px] font-bold ${
                      compareStats.totalDiff === 0
                        ? 'bg-white text-[#5b7563]'
                        : compareStats.totalIsGood
                          ? 'bg-white/80 text-[#1a5938]'
                          : 'bg-white/80 text-rose-700'
                    }`}
                  >
                    {compareStats.totalIsNew ? (
                      'Novo'
                    ) : compareStats.totalPctChange === null ? (
                      '0,0%'
                    ) : (
                      <>
                        {compareStats.totalDiff > 0 ? (
                          <ArrowUp className="h-3 w-3" />
                        ) : compareStats.totalDiff < 0 ? (
                          <ArrowDown className="h-3 w-3" />
                        ) : (
                          <Minus className="h-3 w-3" />
                        )}
                        {`${compareStats.totalPctChange > 0 ? '+' : ''}${formatPercent(compareStats.totalPctChange)}`}
                      </>
                    )}
                  </span>
                </div>
              </div>
            </div>
          </section>

          {compareStats.rows.length === 0 ? (
            <section className="rounded-[24px] border border-[#e0e8df] bg-white p-10 text-center text-xs text-[#6e8d77] shadow-[0_4px_20px_rgba(18,53,36,0.04)]">
              Nenhum lançamento confirmado em {formatMonthTitle(monthA)} ou{' '}
              {formatMonthTitle(monthB)}.
            </section>
          ) : (
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              {/* Gráfico agrupado compacto */}
              <section className="rounded-[24px] border border-[#dce6db] bg-gradient-to-b from-[#edf3ec] to-[#dfe8de] p-5 shadow-[0_4px_20px_rgba(18,53,36,0.05)] lg:col-span-5 flex flex-col">
                <div className="mb-3">
                  <h4 className="text-sm font-bold text-[#123524]">
                    Principais categorias
                  </h4>
                  <p className="text-[11px] text-[#5b7563]">
                    {monthALabel} vs {monthBLabel}
                  </p>
                </div>
                <div className="h-64 flex-1 min-h-[240px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={compareStats.chartData}
                      margin={{ top: 10, right: 6, left: -12, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#cddacb" vertical={false} />
                      <XAxis
                        dataKey="name"
                        tick={{ fontSize: 10, fill: '#3f5f4b', fontWeight: 600 }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        tick={{ fontSize: 10, fill: '#5b7563' }}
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
                          name === 'mesA' ? formatMonthTitle(monthA) : formatMonthTitle(monthB),
                        ]}
                        contentStyle={{
                          borderRadius: '14px',
                          border: '1px solid #d5e2d3',
                          boxShadow: '0 8px 24px rgba(18,53,36,0.12)',
                          fontSize: '12px',
                        }}
                      />
                      <Bar
                        dataKey="mesA"
                        fill="#84b898"
                        radius={[6, 6, 3, 3]}
                        maxBarSize={22}
                      />
                      <Bar
                        dataKey="mesB"
                        fill="#123524"
                        radius={[6, 6, 3, 3]}
                        maxBarSize={22}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <div className="mt-3 flex flex-wrap items-center justify-center gap-4 rounded-2xl bg-white/80 px-3 py-2 text-[11px] font-semibold text-[#123524]">
                  <span className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm bg-[#84b898]" />
                    {formatMonthTitle(monthA)}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm bg-[#123524]" />
                    {formatMonthTitle(monthB)}
                  </span>
                </div>
              </section>

              {/* Tabela/lista detalhada por categoria */}
              <section className="rounded-[24px] border border-[#e0e8df] bg-white p-5 shadow-[0_4px_20px_rgba(18,53,36,0.04)] lg:col-span-7 space-y-3">
                <h4 className="text-sm font-bold text-[#123524]">
                  Variação por categoria ({compareStats.rows.length})
                </h4>

                <div className="space-y-2.5">
                  {compareStats.rows.map((row) => {
                    const widthA = row.maxVal > 0 ? (row.valA / row.maxVal) * 100 : 0
                    const widthB = row.maxVal > 0 ? (row.valB / row.maxVal) * 100 : 0
                    return (
                      <div
                        key={row.id}
                        className="rounded-2xl bg-[#f3f7f2] p-3.5 space-y-2.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white shadow-xs"
                              style={{ backgroundColor: row.cor }}
                            >
                              <CategoryIcon name={row.icone} className="h-4 w-4" />
                            </span>
                            <div className="min-w-0">
                              <p className="truncate text-xs font-bold text-[#123524]">
                                {row.nome}
                              </p>
                              <p className="text-[11px] tabular-nums text-[#6e8d77]">
                                {row.diff > 0 ? '+' : ''}
                                {formatCurrency(row.diff)} em relação a {monthALabel}
                              </p>
                            </div>
                          </div>

                          <span
                            className={`inline-flex shrink-0 items-center gap-0.5 rounded-full px-2.5 py-1 text-[11px] font-bold tabular-nums ${
                              row.diff === 0
                                ? 'bg-white text-[#5b7563]'
                                : row.isGoodTrend
                                  ? 'bg-[#e9f7c9] text-[#1a5938]'
                                  : 'bg-rose-50 text-rose-700'
                            }`}
                          >
                            {row.isNew ? (
                              'Novo'
                            ) : row.pctChange === null ? (
                              '0,0%'
                            ) : (
                              <>
                                {row.diff > 0 ? (
                                  <ArrowUp className="h-3 w-3" />
                                ) : row.diff < 0 ? (
                                  <ArrowDown className="h-3 w-3" />
                                ) : (
                                  <Minus className="h-3 w-3" />
                                )}
                                {`${row.pctChange > 0 ? '+' : ''}${formatPercent(row.pctChange)}`}
                              </>
                            )}
                          </span>
                        </div>

                        <div className="grid grid-cols-2 gap-3 text-[11px]">
                          <div className="space-y-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-medium text-[#6e8d77] truncate">
                                {monthALabel}
                              </span>
                              <span className="font-bold tabular-nums text-[#3f5f4b]">
                                {formatCurrency(row.valA)}
                              </span>
                            </div>
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#e2eae1]">
                              <div
                                className="h-full rounded-full bg-[#84b898] transition-all duration-300"
                                style={{ width: `${widthA}%` }}
                              />
                            </div>
                          </div>
                          <div className="space-y-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-medium text-[#6e8d77] truncate">
                                {monthBLabel}
                              </span>
                              <span className="font-bold tabular-nums text-[#123524]">
                                {formatCurrency(row.valB)}
                              </span>
                            </div>
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#e2eae1]">
                              <div
                                className="h-full rounded-full bg-[#123524] transition-all duration-300"
                                style={{ width: `${widthB}%` }}
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </section>
            </div>
          )}
        </div>
      )}

      {/* ============ SUB-ABA 3: VISÃO GERAL (REFORMULADA COM FILTROS E MÉDIA TRACEJADA) ============ */}
      {subTab === 'visao_geral' && (
        <section className="rounded-[24px] border border-[#dce6db] bg-gradient-to-b from-[#edf3ec] to-[#dfe8de] p-5 shadow-[0_4px_20px_rgba(18,53,36,0.05)] space-y-5">
          {/* Topo + filtros */}
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h3 className="text-base font-bold text-[#123524]">Visão geral anual</h3>
              <p className="text-xs text-[#5b7563]">
                {overviewStats.selectedCat
                  ? `Evolução de ${overviewStats.selectedCat.nome}`
                  : `Total mensal de ${overviewType === 'gasto' ? 'gastos' : 'ganhos'}`}{' '}
                com linha tracejada da média
              </p>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 lg:w-auto">
              {/* Filtro Gastos | Ganhos */}
              <div className="grid grid-cols-2 rounded-full bg-white/80 p-1">
                {(
                  [
                    { key: 'gasto', label: 'Gastos' },
                    { key: 'entrada', label: 'Ganhos' },
                  ] as const
                ).map(({ key, label }) => {
                  const active = overviewType === key
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => {
                        setOverviewType(key)
                        setOverviewCategoryId('todas')
                      }}
                      className={`rounded-full px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                        active
                          ? 'bg-[#123524] text-[#d4f97a]'
                          : 'text-[#5b7563] hover:text-[#123524]'
                      }`}
                    >
                      {label}
                    </button>
                  )
                })}
              </div>

              {/* Filtro Categoria */}
              <CustomSelect
                value={overviewCategoryId}
                onChange={setOverviewCategoryId}
                options={overviewCategoryOptions}
                variant="compact"
                className="w-full sm:w-52"
                ariaLabel="Filtrar por categoria"
              />

              {/* Filtro Ano / 12 meses */}
              <CustomSelect
                value={overviewPeriod}
                onChange={setOverviewPeriod}
                options={overviewPeriodOptions}
                variant="compact"
                className="w-full sm:w-44"
                ariaLabel="Selecionar ano ou período"
              />
            </div>
          </div>

          {/* KPIs do filtro selecionado */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <div className="rounded-2xl bg-white/85 px-4 py-3 backdrop-blur-xs">
              <p className="text-[10px] font-bold tracking-wider text-[#6e8d77] uppercase">
                Total no período
              </p>
              <p className="mt-1 text-lg font-bold tabular-nums text-[#123524]">
                {formatCurrency(overviewStats.total)}
              </p>
            </div>
            <div className="rounded-2xl bg-white/85 px-4 py-3 backdrop-blur-xs">
              <p className="text-[10px] font-bold tracking-wider text-[#6e8d77] uppercase">
                Média mensal
              </p>
              <p className="mt-1 text-lg font-bold tabular-nums text-[#123524]">
                {formatCurrency(overviewStats.average)}
              </p>
              <p className="text-[10px] font-medium text-[#6e8d77]">
                {overviewStats.monthsWithDataCount > 0
                  ? `em ${overviewStats.monthsWithDataCount} ${
                      overviewStats.monthsWithDataCount === 1 ? 'mês com valor' : 'meses com valor'
                    }`
                  : 'sem dados ainda'}
              </p>
            </div>
            <div className="rounded-2xl bg-white/85 px-4 py-3 backdrop-blur-xs">
              <p className="text-[10px] font-bold tracking-wider text-[#6e8d77] uppercase">
                Maior mês
              </p>
              <p className="mt-1 text-lg font-bold tabular-nums text-[#123524]">
                {overviewStats.highest ? formatCurrency(overviewStats.highest.valor) : '—'}
              </p>
              <p className="text-[10px] font-medium text-[#6e8d77]">
                {overviewStats.highest ? overviewStats.highest.fullLabel : 'sem dados'}
              </p>
            </div>
            <div className="rounded-2xl bg-white/85 px-4 py-3 backdrop-blur-xs">
              <p className="text-[10px] font-bold tracking-wider text-[#6e8d77] uppercase">
                Menor mês
              </p>
              <p className="mt-1 text-lg font-bold tabular-nums text-[#123524]">
                {overviewStats.lowest ? formatCurrency(overviewStats.lowest.valor) : '—'}
              </p>
              <p className="text-[10px] font-medium text-[#6e8d77]">
                {overviewStats.lowest ? overviewStats.lowest.fullLabel : 'sem dados'}
              </p>
            </div>
          </div>

          {/* Gráfico com linha tracejada da média */}
          {overviewStats.total === 0 ? (
            <div className="flex h-72 items-center justify-center rounded-2xl bg-white/70 text-xs font-medium text-[#5b7563]">
              Nenhum lançamento confirmado para esse filtro no período selecionado.
            </div>
          ) : (
            <div className="rounded-2xl bg-white/75 p-4 backdrop-blur-xs space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-[#123524]">
                <span className="flex items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 rounded-sm"
                    style={{ backgroundColor: overviewStats.barColor }}
                  />
                  {overviewStats.selectedCat
                    ? overviewStats.selectedCat.nome
                    : overviewType === 'gasto'
                      ? 'Gastos'
                      : 'Ganhos'}
                </span>
                <span className="inline-flex items-center gap-2 rounded-full bg-[#f3f7f2] px-3 py-1 text-[11px] font-bold text-[#123524]">
                  <span
                    className="inline-block w-5 border-t-2 border-dashed"
                    style={{ borderColor: overviewStats.refLineColor }}
                  />
                  Média: <span className="tabular-nums">{formatCurrency(overviewStats.average)}</span>
                </span>
              </div>

              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={overviewStats.data}
                    margin={{ top: 20, right: 10, left: -10, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#d5e1d3" vertical={false} />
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
                      labelFormatter={(_label, payload) =>
                        payload && payload[0]?.payload?.fullLabel
                          ? String(payload[0].payload.fullLabel)
                          : String(_label)
                      }
                      formatter={(value: number) => [
                        formatCurrency(value),
                        overviewStats.selectedCat
                          ? overviewStats.selectedCat.nome
                          : overviewType === 'gasto'
                            ? 'Gastos'
                            : 'Ganhos',
                      ]}
                      contentStyle={{
                        borderRadius: '14px',
                        border: '1px solid #d5e2d3',
                        boxShadow: '0 8px 24px rgba(18,53,36,0.12)',
                        fontSize: '12px',
                      }}
                    />
                    <Bar
                      dataKey="valor"
                      fill={overviewStats.barColor}
                      radius={[8, 8, 4, 4]}
                      maxBarSize={32}
                      animationDuration={550}
                    />
                    {overviewStats.average > 0 && (
                      <ReferenceLine
                        y={overviewStats.average}
                        stroke={overviewStats.refLineColor}
                        strokeDasharray="6 4"
                        strokeWidth={2}
                        ifOverflow="extendDomain"
                        label={{
                          value: 'Média',
                          position: 'insideTopRight',
                          fill: overviewStats.refLineColor,
                          fontSize: 11,
                          fontWeight: 700,
                        }}
                      />
                    )}
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  )
}