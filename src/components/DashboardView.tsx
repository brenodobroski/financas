import { useMemo, useState } from 'react'
import {
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  Bell,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  Plus,
  Search,
  TrendingDown,
  TrendingUp,
  Wallet,
} from 'lucide-react'
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import { Categoria, Conta, Lancamento, TipoLancamento } from '../types/finance'
import { CategoryIcon } from '../utils/categoryIcons'
import { formatDateBR, monthKeyFromIso, shiftMonthKey, todayIso } from '../utils/dates'
import { formatCurrency, formatMonthTitle, formatPercent } from '../utils/format'
import { CustomMonthPicker } from './ui/CustomMonthPicker'

interface DashboardViewProps {
  contas: Conta[]
  categorias: Categoria[]
  lancamentos: Lancamento[]
  onOpenPendingModal: () => void
  onNewLancamento: (initialTipo?: TipoLancamento) => void
  onOpenAtividade: () => void
  onEditLancamento: (item: Lancamento) => void
  onConfirmLancamento: (item: Lancamento) => Promise<void>
  pendingDueCount: number
}

const FALLBACK_COLORS = [
  '#123524',
  '#2d6a4f',
  '#529471',
  '#84b898',
  '#a6f466',
  '#ea580c',
  '#dc2626',
  '#2563eb',
]

export function DashboardView({
  contas,
  categorias,
  lancamentos,
  onOpenPendingModal,
  onNewLancamento,
  onOpenAtividade,
  onEditLancamento,
  onConfirmLancamento,
  pendingDueCount,
}: DashboardViewProps) {
  const currentMonthKey = useMemo(() => monthKeyFromIso(todayIso()), [])
  const [selectedMonth, setSelectedMonth] = useState<string>(currentMonthKey)
  const [hideBalance, setHideBalance] = useState(false)
  const [tableSearch, setTableSearch] = useState('')

  const catMap = useMemo(() => new Map(categorias.map((c) => [c.id, c])), [categorias])
  const contaMap = useMemo(() => new Map(contas.map((c) => [c.id, c])), [contas])

  const confirmed = useMemo(
    () => lancamentos.filter((l) => l.status === 'confirmado'),
    [lancamentos],
  )

  const prevMonthKey = useMemo(() => shiftMonthKey(selectedMonth, -1), [selectedMonth])

  const accountBalances = useMemo(() => {
    const map = new Map<string, number>()
    for (const c of contas) {
      map.set(c.id, Number(c.saldo_inicial))
    }
    for (const l of confirmed) {
      const prev = map.get(l.conta_id) ?? 0
      map.set(l.conta_id, l.tipo === 'entrada' ? prev + l.valor : prev - l.valor)
    }
    return contas
      .filter((c) => c.ativa || (map.get(c.id) ?? 0) !== 0)
      .map((c) => ({
        conta: c,
        saldo: map.get(c.id) ?? 0,
      }))
  }, [contas, confirmed])

  const totalBalance = useMemo(
    () => accountBalances.reduce((acc, item) => acc + item.saldo, 0),
    [accountBalances],
  )

  const formattedTotal = formatCurrency(totalBalance)
  const [totalMain, totalCents] = formattedTotal.split(',')

  const monthStats = useMemo(() => {
    let curIn = 0
    let curOut = 0
    let prevIn = 0
    let prevOut = 0

    for (const l of confirmed) {
      const mk = monthKeyFromIso(l.data_lancamento)
      if (mk === selectedMonth) {
        if (l.tipo === 'entrada') curIn += l.valor
        else curOut += l.valor
      } else if (mk === prevMonthKey) {
        if (l.tipo === 'entrada') prevIn += l.valor
        else prevOut += l.valor
      }
    }

    const inDelta = prevIn > 0 ? ((curIn - prevIn) / prevIn) * 100 : null
    const outDelta = prevOut > 0 ? ((curOut - prevOut) / prevOut) * 100 : null

    return { curIn, curOut, inDelta, outDelta }
  }, [confirmed, selectedMonth, prevMonthKey])

  const pendingTotal = useMemo(() => {
    return lancamentos
      .filter((l) => l.status === 'pendente')
      .reduce((acc, l) => acc + l.valor, 0)
  }, [lancamentos])

  const pendingCountAll = useMemo(
    () => lancamentos.filter((l) => l.status === 'pendente').length,
    [lancamentos],
  )

  const pieData = useMemo(() => {
    const totals = new Map<string, number>()

    for (const l of confirmed) {
      if (l.tipo !== 'gasto') continue
      if (monthKeyFromIso(l.data_lancamento) !== selectedMonth) continue
      totals.set(l.categoria_id, (totals.get(l.categoria_id) ?? 0) + l.valor)
    }

    const totalGastos = Array.from(totals.values()).reduce((a, b) => a + b, 0)

    return {
      totalGastos,
      items: Array.from(totals.entries())
        .map(([catId, valor], idx) => {
          const cat = catMap.get(catId)
          return {
            id: catId,
            nome: cat?.nome ?? 'Sem categoria',
            valor,
            percent: totalGastos > 0 ? (valor / totalGastos) * 100 : 0,
            cor: cat?.cor || FALLBACK_COLORS[idx % FALLBACK_COLORS.length],
            icone: cat?.icone ?? null,
          }
        })
        .sort((a, b) => b.valor - a.valor),
    }
  }, [confirmed, catMap, selectedMonth])

  const recentLancamentos = useMemo(() => {
    const q = tableSearch.trim().toLowerCase()
    return [...lancamentos]
      .filter((l) => {
        if (!q) return true
        const catName = catMap.get(l.categoria_id)?.nome.toLowerCase() ?? ''
        const contaName = contaMap.get(l.conta_id)?.nome.toLowerCase() ?? ''
        return (
          l.descricao.toLowerCase().includes(q) ||
          catName.includes(q) ||
          contaName.includes(q)
        )
      })
      .sort((a, b) => {
        if (a.data_lancamento !== b.data_lancamento) {
          return b.data_lancamento.localeCompare(a.data_lancamento)
        }
        return b.criado_em.localeCompare(a.criado_em)
      })
      .slice(0, 7)
  }, [lancamentos, tableSearch, catMap, contaMap])

  const shortMonthName = formatMonthTitle(selectedMonth).split(' ')[0]

  return (
    <div className="space-y-5">
      {/* ==================== MOBILE HERO (forest/lime look, + moved to bottom nav) ==================== */}
      <section className="md:hidden rounded-b-[28px] bg-gradient-to-b from-[#0e2d1e] via-[#123524] to-[#1a4932] px-5 pt-5 pb-5 text-white shadow-[0_12px_30px_rgba(18,53,36,0.16)]">
        <div className="flex items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-base font-bold tracking-tight text-white">Olá, bem-vindo</h2>
            <p className="text-[11px] text-[#a5c1ad]">Seu dinheiro em um só lugar.</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenPendingModal}
              className="relative flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur transition hover:bg-white/20 cursor-pointer"
              title="Lançamentos pendentes"
            >
              <Bell className="h-4 w-4" />
              {pendingDueCount > 0 && (
                <span className="absolute top-2 right-2 h-2 w-2 rounded-full bg-[#d4f97a] ring-2 ring-[#123524] animate-pulse" />
              )}
            </button>
          </div>
        </div>

        <div className="rounded-[20px] border border-white/10 bg-white/7 p-4 backdrop-blur-md">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#c8dacb]">Saldo total</span>
            <button
              type="button"
              onClick={() => setHideBalance((v) => !v)}
              className="flex h-7 w-7 items-center justify-center rounded-full bg-white/10 text-[#d8e6da] cursor-pointer"
            >
              {hideBalance ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
            </button>
          </div>
          <div className="mt-1.5 tabular-nums">
            {hideBalance ? (
              <span className="text-3xl font-semibold tracking-wider text-white">R$ ••••••</span>
            ) : (
              <span className="text-3xl font-semibold tracking-tight text-white">
                {totalMain}
                {totalCents !== undefined && (
                  <span className="text-xl font-normal text-[#9fbba6]">,{totalCents}</span>
                )}
              </span>
            )}
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2.5">
            <div className="rounded-xl border border-white/8 bg-[#0b2318]/55 px-3 py-2.5">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#c8dacb]">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#d4f97a] text-[#123524]">
                  <ArrowUpRight className="h-3 w-3 stroke-[2.5]" />
                </span>
                Entradas
              </div>
              <p className="mt-1.5 text-sm font-semibold tabular-nums text-white">
                {hideBalance ? '••••' : formatCurrency(monthStats.curIn)}
              </p>
            </div>
            <div className="rounded-xl border border-white/8 bg-[#0b2318]/55 px-3 py-2.5">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#c8dacb]">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white text-[#123524]">
                  <ArrowDownLeft className="h-3 w-3 stroke-[2.5]" />
                </span>
                Gastos
              </div>
              <p className="mt-1.5 text-sm font-semibold tabular-nums text-white">
                {hideBalance ? '••••' : formatCurrency(monthStats.curOut)}
              </p>
            </div>
          </div>
        </div>

        <div className="mt-3 space-y-1.5">
          {accountBalances.map(({ conta, saldo }) => (
            <div
              key={conta.id}
              className="flex items-center justify-between rounded-xl border border-white/10 bg-white/8 px-3.5 py-2"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: conta.cor || '#d4f97a' }}
                />
                <span className="truncate text-xs font-medium text-[#eaf2ec]">{conta.nome}</span>
              </div>
              <span className="text-xs font-bold tabular-nums text-white">
                {hideBalance ? '••••' : formatCurrency(saldo)}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* ==================== DESKTOP RAMTABS-STYLE HEADER ==================== */}
      <div className="hidden md:flex items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-[#102418]">
            Bem-vindo de volta!
          </h2>
          <p className="mt-0.5 text-xs text-[#6f8375]">
            Acompanhe suas finanças de {formatMonthTitle(selectedMonth)} em um só lugar.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => onNewLancamento('entrada')}
            className="flex items-center gap-1.5 rounded-xl border border-[#dce4dc] bg-white px-3.5 py-2 text-xs font-bold text-[#102418] transition hover:bg-[#f2f6f2] cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Nova entrada
          </button>
          <button
            type="button"
            onClick={() => onNewLancamento('gasto')}
            className="flex items-center gap-1.5 rounded-xl bg-[#b6f47e] px-3.5 py-2 text-xs font-bold text-[#102418] shadow-xs transition hover:bg-[#a6ec68] active:scale-[0.98] cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
            Novo gasto
          </button>
        </div>
      </div>

      {/* ==================== DESKTOP 4 KPI CARDS ==================== */}
      <div className="hidden md:grid grid-cols-2 xl:grid-cols-4 gap-4">
        {/* KPI 1: Saldo total */}
        <div className="rounded-2xl border border-[#e6ece6] bg-white p-4 shadow-[0_1px_3px_rgba(16,36,24,0.03)] transition hover:border-[#c9dec6]">
          <div className="flex items-center justify-between text-xs font-medium text-[#5c7063]">
            <span className="flex items-center gap-1.5">
              <Wallet className="h-3.5 w-3.5 text-[#123524]" />
              Saldo total
            </span>
            <button
              type="button"
              onClick={() => setHideBalance((v) => !v)}
              className="rounded-lg p-1 text-[#7c8f82] hover:bg-[#f2f6f2] hover:text-[#102418] cursor-pointer"
              aria-label={hideBalance ? 'Mostrar saldo' : 'Ocultar saldo'}
            >
              {hideBalance ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
            </button>
          </div>
          <p className="mt-2.5 text-2xl font-bold tabular-nums tracking-tight text-[#102418]">
            {hideBalance ? 'R$ •••••' : formatCurrency(totalBalance)}
          </p>
          <p className="mt-1.5 text-[11px] font-medium text-[#6f8375]">
            {accountBalances.length} {accountBalances.length === 1 ? 'conta ativa' : 'contas ativas'}
          </p>
        </div>

        {/* KPI 2: Gastos do mês */}
        <div className="rounded-2xl border border-[#e6ece6] bg-white p-4 shadow-[0_1px_3px_rgba(16,36,24,0.03)] transition hover:border-[#c9dec6]">
          <div className="flex items-center gap-1.5 text-xs font-medium text-[#5c7063]">
            <TrendingDown className="h-3.5 w-3.5 text-rose-500" />
            Gastos ({shortMonthName})
          </div>
          <p className="mt-2.5 text-2xl font-bold tabular-nums tracking-tight text-[#102418]">
            {hideBalance ? '••••' : formatCurrency(monthStats.curOut)}
          </p>
          <p className="mt-1.5 text-[11px] font-semibold">
            {monthStats.outDelta === null ? (
              <span className="text-[#7c8f82]">Sem base no mês anterior</span>
            ) : (
              <span className={monthStats.outDelta <= 0 ? 'text-emerald-600' : 'text-rose-600'}>
                {monthStats.outDelta > 0 ? '▲' : '▼'} {formatPercent(Math.abs(monthStats.outDelta))} vs. mês anterior
              </span>
            )}
          </p>
        </div>

        {/* KPI 3: Entradas do mês */}
        <div className="rounded-2xl border border-[#e6ece6] bg-white p-4 shadow-[0_1px_3px_rgba(16,36,24,0.03)] transition hover:border-[#c9dec6]">
          <div className="flex items-center gap-1.5 text-xs font-medium text-[#5c7063]">
            <TrendingUp className="h-3.5 w-3.5 text-emerald-600" />
            Entradas ({shortMonthName})
          </div>
          <p className="mt-2.5 text-2xl font-bold tabular-nums tracking-tight text-[#102418]">
            {hideBalance ? '••••' : formatCurrency(monthStats.curIn)}
          </p>
          <p className="mt-1.5 text-[11px] font-semibold">
            {monthStats.inDelta === null ? (
              <span className="text-[#7c8f82]">Sem base no mês anterior</span>
            ) : (
              <span className={monthStats.inDelta >= 0 ? 'text-emerald-600' : 'text-rose-600'}>
                {monthStats.inDelta >= 0 ? '▲' : '▼'} {formatPercent(Math.abs(monthStats.inDelta))} vs. mês anterior
              </span>
            )}
          </p>
        </div>

        {/* KPI 4: Pendências */}
        <button
          type="button"
          onClick={onOpenPendingModal}
          className="rounded-2xl border border-[#e6ece6] bg-white p-4 text-left shadow-[0_1px_3px_rgba(16,36,24,0.03)] transition hover:border-[#a6ec68] hover:bg-[#fcfff9] cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs font-medium text-[#5c7063]">
            <span className="flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-amber-500" />
              Pendentes
            </span>
            {pendingDueCount > 0 && (
              <span className="rounded-full bg-[#b6f47e] px-2 py-0.5 text-[10px] font-bold text-[#102418]">
                {pendingDueCount} hoje
              </span>
            )}
          </div>
          <p className="mt-2.5 text-2xl font-bold tabular-nums tracking-tight text-[#102418]">
            {hideBalance ? '••••' : formatCurrency(pendingTotal)}
          </p>
          <p className="mt-1.5 text-[11px] font-medium text-[#6f8375]">
            {pendingCountAll} {pendingCountAll === 1 ? 'lançamento pendente' : 'lançamentos pendentes'}
          </p>
        </button>
      </div>

      {/* ==================== MIDDLE ROW: PIE + CONTAS ==================== */}
      <div className="grid grid-cols-1 gap-4 px-4 md:px-0 lg:grid-cols-12">
        {/* Gastos por categoria */}
        <section className="rounded-2xl border border-[#e6ece6] bg-white p-5 shadow-[0_1px_3px_rgba(16,36,24,0.03)] lg:col-span-7 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div>
              <h3 className="text-sm font-bold text-[#102418]">Gastos por categoria</h3>
              <p className="text-[11px] text-[#6f8375]">Apenas lançamentos confirmados</p>
            </div>
            <CustomMonthPicker
              value={selectedMonth}
              onChange={setSelectedMonth}
              className="w-40 sm:w-44"
              variant="compact"
            />
          </div>

          {pieData.items.length === 0 ? (
            <div className="flex flex-1 items-center justify-center py-10 text-center text-xs text-[#6f8375]">
              Nenhum gasto confirmado em {formatMonthTitle(selectedMonth)}.
            </div>
          ) : (
            <div className="mt-4 grid grid-cols-1 items-center gap-4 sm:grid-cols-2 flex-1">
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData.items}
                      dataKey="valor"
                      nameKey="nome"
                      cx="50%"
                      cy="50%"
                      innerRadius={52}
                      outerRadius={82}
                      paddingAngle={3}
                      stroke="none"
                      animationDuration={550}
                    >
                      {pieData.items.map((entry) => (
                        <Cell key={entry.id} fill={entry.cor} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value: number, name: string) => {
                        const pct = pieData.totalGastos > 0 ? (value / pieData.totalGastos) * 100 : 0
                        return [`${formatCurrency(value)} (${formatPercent(pct)})`, name]
                      }}
                      contentStyle={{
                        borderRadius: '12px',
                        border: '1px solid #e6ece6',
                        fontSize: '12px',
                        boxShadow: '0 8px 24px rgba(16,36,24,0.1)',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="space-y-1.5 max-h-52 overflow-y-auto pr-1">
                {pieData.items.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2 rounded-xl bg-[#f6f8f6] px-3 py-2 transition hover:bg-[#ecf2ec]"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-white"
                        style={{ backgroundColor: item.cor }}
                      >
                        <CategoryIcon name={item.icone} className="h-3.5 w-3.5" />
                      </span>
                      <span className="truncate text-xs font-semibold text-[#102418]">
                        {item.nome}
                      </span>
                    </div>
                    <div className="text-right shrink-0 tabular-nums">
                      <span className="text-xs font-bold text-[#102418]">
                        {formatCurrency(item.valor)}
                      </span>
                      <span className="ml-1.5 text-[10px] font-medium text-[#6f8375]">
                        {formatPercent(item.percent)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Suas contas */}
        <section className="hidden lg:flex lg:col-span-5 flex-col rounded-2xl border border-[#e6ece6] bg-white p-5 shadow-[0_1px_3px_rgba(16,36,24,0.03)]">
          <div className="flex items-center justify-between mb-3.5">
            <div>
              <h3 className="text-sm font-bold text-[#102418]">Suas contas</h3>
              <p className="text-[11px] text-[#6f8375]">Saldo atualizado por conta</p>
            </div>
            <Wallet className="h-4 w-4 text-[#7c8f82]" />
          </div>

          <div className="space-y-2.5 flex-1">
            {accountBalances.length === 0 ? (
              <p className="py-8 text-center text-xs text-[#6f8375]">
                Nenhuma conta cadastrada.
              </p>
            ) : (
              accountBalances.map(({ conta, saldo }) => (
                <div
                  key={conta.id}
                  className="flex items-center justify-between rounded-2xl border border-[#e9efe9] bg-gradient-to-r from-[#f8faf8] to-white px-4 py-3 transition hover:border-[#b6f47e]"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white shadow-xs"
                      style={{ backgroundColor: conta.cor || '#123524' }}
                    >
                      <Wallet className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-[#102418]">
                        {conta.nome}
                        {!conta.ativa ? ' (arquivada)' : ''}
                      </p>
                      <p className="text-[10px] text-[#6f8375]">
                        Saldo inicial: {formatCurrency(conta.saldo_inicial)}
                      </p>
                    </div>
                  </div>
                  <span className="ml-2 shrink-0 text-sm font-bold tabular-nums text-[#102418]">
                    {hideBalance ? '••••' : formatCurrency(saldo)}
                  </span>
                </div>
              ))
            )}
          </div>
        </section>
      </div>

      {/* ==================== BOTTOM ROW: ÚLTIMOS LANÇAMENTOS ==================== */}
      <section className="mx-4 md:mx-0 rounded-2xl border border-[#e6ece6] bg-white shadow-[0_1px_3px_rgba(16,36,24,0.03)] overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-[#eef2ee]">
          <div>
            <h3 className="text-sm font-bold text-[#102418]">Últimos lançamentos</h3>
            <p className="text-[11px] text-[#6f8375]">Movimentações mais recentes</p>
          </div>

          <div className="flex items-center gap-2.5 w-full sm:w-auto">
            <div className="relative flex-1 sm:w-56">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#7c8f82]" />
              <input
                type="text"
                value={tableSearch}
                onChange={(e) => setTableSearch(e.target.value)}
                placeholder="Pesquisar..."
                className="w-full rounded-xl border border-[#e2e8e2] bg-[#f7f9f7] py-1.5 pl-8 pr-3 text-xs text-[#102418] outline-none focus:border-[#9ef058] focus:bg-white"
              />
            </div>

            <button
              type="button"
              onClick={onOpenAtividade}
              className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-[#e2e8e2] bg-white px-3 py-1.5 text-xs font-semibold text-[#102418] transition hover:bg-[#f2f6f2] cursor-pointer"
            >
              Ver todos
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {recentLancamentos.length === 0 ? (
          <div className="py-12 text-center text-xs text-[#6f8375]">
            Nenhum lançamento encontrado.
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#f8faf8] text-[11px] font-semibold uppercase tracking-wide text-[#6f8375] border-b border-[#eef2ee]">
                    <th className="px-5 py-2.5">Data</th>
                    <th className="px-4 py-2.5">Descrição</th>
                    <th className="px-4 py-2.5">Categoria</th>
                    <th className="px-4 py-2.5">Conta</th>
                    <th className="px-4 py-2.5 text-right">Valor</th>
                    <th className="px-5 py-2.5 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f1f4f1] text-xs">
                  {recentLancamentos.map((item) => {
                    const isEntrada = item.tipo === 'entrada'
                    const isPendente = item.status === 'pendente'
                    const cat = catMap.get(item.categoria_id)
                    const conta = contaMap.get(item.conta_id)
                    return (
                      <tr
                        key={item.id}
                        onClick={() => onEditLancamento(item)}
                        className="transition hover:bg-[#f8faf8] cursor-pointer"
                      >
                        <td className="px-5 py-3 text-[#55695c] whitespace-nowrap">
                          {formatDateBR(item.data_lancamento)}
                        </td>
                        <td className="px-4 py-3 font-semibold text-[#102418]">
                          <div className="flex items-center gap-2.5">
                            <span
                              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-white"
                              style={{
                                backgroundColor: cat?.cor || (isEntrada ? '#123524' : '#ef4444'),
                              }}
                            >
                              {cat ? (
                                <CategoryIcon name={cat.icone} className="h-3.5 w-3.5" />
                              ) : isEntrada ? (
                                <ArrowUpRight className="h-3.5 w-3.5" />
                              ) : (
                                <ArrowDownLeft className="h-3.5 w-3.5" />
                              )}
                            </span>
                            <span className="truncate max-w-[260px]">{item.descricao}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-[#55695c] whitespace-nowrap">
                          {cat?.nome ?? 'Categoria'}
                        </td>
                        <td className="px-4 py-3 text-[#55695c] whitespace-nowrap">
                          {conta?.nome ?? 'Conta'}
                        </td>
                        <td
                          className={`px-4 py-3 text-right font-bold tabular-nums whitespace-nowrap ${
                            isEntrada ? 'text-emerald-700' : 'text-[#102418]'
                          }`}
                        >
                          {isEntrada ? '+' : '-'}
                          {formatCurrency(item.valor)}
                        </td>
                        <td className="px-5 py-3 text-right whitespace-nowrap">
                          {isPendente ? (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation()
                                void onConfirmLancamento(item)
                              }}
                              className="inline-flex items-center gap-1 rounded-full bg-[#fef3c7] px-2.5 py-1 text-[10px] font-bold text-amber-800 hover:bg-[#fde68a] cursor-pointer"
                              title="Clique para confirmar"
                            >
                              <CheckCircle2 className="h-3 w-3" />
                              Confirmar
                            </button>
                          ) : (
                            <span className="inline-flex items-center rounded-full bg-[#e9f8e1] px-2.5 py-1 text-[10px] font-bold text-[#1d6334]">
                              Confirmado
                            </span>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile compact rows */}
            <div className="md:hidden divide-y divide-[#eef2ee] px-4">
              {recentLancamentos.map((item) => {
                const isEntrada = item.tipo === 'entrada'
                const isPendente = item.status === 'pendente'
                const cat = catMap.get(item.categoria_id)
                const conta = contaMap.get(item.conta_id)
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onEditLancamento(item)}
                    className="flex w-full items-center justify-between gap-3 py-3 text-left cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white"
                        style={{
                          backgroundColor: cat?.cor || (isEntrada ? '#123524' : '#ef4444'),
                        }}
                      >
                        {cat ? (
                          <CategoryIcon name={cat.icone} className="h-4 w-4" />
                        ) : isEntrada ? (
                          <ArrowUpRight className="h-4 w-4" />
                        ) : (
                          <ArrowDownLeft className="h-4 w-4" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate text-xs font-bold text-[#123524]">
                            {item.descricao}
                          </span>
                          {isPendente && (
                            <span className="rounded-full bg-[#d4f97a] px-1.5 py-0.5 text-[9px] font-bold text-[#123524]">
                              Pendente
                            </span>
                          )}
                        </div>
                        <p className="truncate text-[11px] text-[#6e8d77]">
                          {cat?.nome ?? 'Categoria'} · {conta?.nome ?? 'Conta'} ·{' '}
                          {formatDateBR(item.data_lancamento)}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`shrink-0 text-xs font-bold tabular-nums ${
                        isEntrada ? 'text-emerald-700' : 'text-[#123524]'
                      }`}
                    >
                      {isEntrada ? '+' : '-'}
                      {formatCurrency(item.valor)}
                    </span>
                  </button>
                )
              })}
            </div>
          </>
        )}
      </section>
    </div>
  )
}