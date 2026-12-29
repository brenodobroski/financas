import { useMemo, useState } from 'react'
import {
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Plus,
  Repeat,
  Search,
  SlidersHorizontal,
} from 'lucide-react'
import { Categoria, Conta, FREQUENCIA_LABELS, Lancamento, Tag } from '../types/finance'
import { addDaysIso, formatDateBR, monthKeyFromIso, parseIsoDate, todayIso } from '../utils/dates'
import { formatCurrency } from '../utils/format'
import { CustomMonthPicker } from './ui/CustomMonthPicker'
import { CustomSelect } from './ui/CustomSelect'

interface LancamentosViewProps {
  lancamentos: Lancamento[]
  contas: Conta[]
  categorias: Categoria[]
  tags: Tag[]
  search: string
  onSearchChange: (q: string) => void
  onNew: () => void
  onEdit: (item: Lancamento) => void
  onConfirm: (item: Lancamento) => Promise<void>
}

const SHORT_MONTHS = ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ']

function formatGroupHeading(iso: string, today: string, yesterday: string): string {
  const { month, day } = parseIsoDate(iso)
  const datePart = `${String(day).padStart(2, '0')} ${SHORT_MONTHS[month - 1]}`
  if (iso === today) return `HOJE · ${datePart}`
  if (iso === yesterday) return `ONTEM · ${datePart}`
  return formatDateBR(iso)
}

export function LancamentosView({
  lancamentos,
  contas,
  categorias,
  tags,
  search,
  onSearchChange,
  onNew,
  onEdit,
  onConfirm,
}: LancamentosViewProps) {
  const today = useMemo(() => todayIso(), [])
  const yesterday = useMemo(() => addDaysIso(today, -1), [today])

  const [monthFilter, setMonthFilter] = useState<string>(monthKeyFromIso(today))
  const [tipoFilter, setTipoFilter] = useState<'todos' | 'entrada' | 'gasto'>('todos')
  const [statusFilter, setStatusFilter] = useState<string>('todos')
  const [contaFilter, setContaFilter] = useState<string>('todas')
  const [catFilter, setCatFilter] = useState<string>('todas')
  const [tagFilter, setTagFilter] = useState<string>('todas')
  const [showFilters, setShowFilters] = useState(false)

  const contaMap = useMemo(() => new Map(contas.map((c) => [c.id, c])), [contas])
  const catMap = useMemo(() => new Map(categorias.map((c) => [c.id, c])), [categorias])
  const tagMap = useMemo(() => new Map(tags.map((t) => [t.id, t])), [tags])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return lancamentos
      .filter((l) => {
        if (monthFilter && monthKeyFromIso(l.data_lancamento) !== monthFilter) return false
        if (tipoFilter !== 'todos' && l.tipo !== tipoFilter) return false
        if (statusFilter !== 'todos' && l.status !== statusFilter) return false
        if (contaFilter !== 'todas' && l.conta_id !== contaFilter) return false
        if (catFilter !== 'todas' && l.categoria_id !== catFilter) return false
        if (tagFilter !== 'todas' && l.tag_id !== tagFilter) return false
        if (q) {
          const catName = catMap.get(l.categoria_id)?.nome.toLowerCase() ?? ''
          if (!l.descricao.toLowerCase().includes(q) && !catName.includes(q)) return false
        }
        return true
      })
      .sort((a, b) => {
        if (a.data_lancamento !== b.data_lancamento) {
          return b.data_lancamento.localeCompare(a.data_lancamento)
        }
        return b.criado_em.localeCompare(a.criado_em)
      })
  }, [lancamentos, search, monthFilter, tipoFilter, statusFilter, contaFilter, catFilter, tagFilter, catMap])

  // Group by date like screenshot #1
  const grouped = useMemo(() => {
    const map = new Map<string, Lancamento[]>()
    for (const item of filtered) {
      const list = map.get(item.data_lancamento) ?? []
      list.push(item)
      map.set(item.data_lancamento, list)
    }
    return Array.from(map.entries())
  }, [filtered])

  return (
    <div className="space-y-4 px-4 pt-5 md:px-0 md:pt-0">
      {/* Header matching screenshot #1 */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-[#123524]">Atividade</h2>
          <p className="text-xs text-[#6e8d77]">
            {filtered.length} {filtered.length === 1 ? 'lançamento' : 'lançamentos'}
          </p>
        </div>

        <button
          type="button"
          onClick={onNew}
          aria-label="Novo lançamento"
          className="flex h-11 w-11 items-center justify-center rounded-full bg-[#d4f97a] text-[#123524] shadow-sm transition hover:bg-[#c5ee64] active:scale-95 cursor-pointer"
        >
          <Plus className="h-5 w-5 stroke-[2.5]" />
        </button>
      </div>

      {/* Search pill */}
      <div>
        <div className="relative">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7c9484]" />
          <input
            type="text"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Buscar descrição ou categoria"
            className="w-full rounded-full border border-[#e0e8df] bg-white py-3 pl-10 pr-4 text-sm text-[#123524] placeholder:text-[#8aa091] shadow-[0_2px_10px_rgba(18,53,36,0.03)] outline-none focus:border-[#123524]"
          />
        </div>
      </div>

      {/* Month pill picker */}
      <CustomMonthPicker
        value={monthFilter}
        onChange={setMonthFilter}
        allowAll
        allLabel="Todos os meses"
        variant="pill"
      />

      {/* Segmented pill control: Todos | Entradas | Gastos */}
      <div className="grid grid-cols-3 rounded-full bg-[#e6ede5] p-1">
        {(
          [
            { key: 'todos', label: 'Todos' },
            { key: 'entrada', label: 'Entradas' },
            { key: 'gasto', label: 'Gastos' },
          ] as const
        ).map(({ key, label }) => {
          const active = tipoFilter === key
          return (
            <button
              key={key}
              type="button"
              onClick={() => setTipoFilter(key)}
              className={`rounded-full py-2.5 text-xs font-bold transition cursor-pointer ${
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

      {/* Category pill + More filters toggle */}
      <div className="flex items-center gap-2">
        <CustomSelect
          value={catFilter}
          onChange={setCatFilter}
          variant="pill"
          className="flex-1"
          ariaLabel="Filtrar por categoria"
          options={[
            { value: 'todas', label: 'Todas as categorias' },
            ...categorias.map((c) => ({
              value: c.id,
              label: c.nome,
              color: c.cor,
            })),
          ]}
        />
        <button
          type="button"
          onClick={() => setShowFilters((v) => !v)}
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border transition cursor-pointer ${
            showFilters
              ? 'border-[#123524] bg-[#123524] text-[#d4f97a]'
              : 'border-[#e0e8df] bg-white text-[#3f5f4b] hover:border-[#bfd0bc]'
          }`}
          title="Mais filtros"
        >
          <SlidersHorizontal className="h-4 w-4" />
        </button>
      </div>

      {showFilters && (
        <div className="grid grid-cols-1 gap-2.5 rounded-3xl border border-[#e0e8df] bg-white p-4 shadow-sm sm:grid-cols-3">
          <CustomSelect
            value={statusFilter}
            onChange={setStatusFilter}
            variant="compact"
            ariaLabel="Filtrar por status"
            options={[
              { value: 'todos', label: 'Status: Todos' },
              { value: 'confirmado', label: 'Confirmados' },
              { value: 'pendente', label: 'Pendentes' },
            ]}
          />
          <CustomSelect
            value={contaFilter}
            onChange={setContaFilter}
            variant="compact"
            ariaLabel="Filtrar por conta"
            options={[
              { value: 'todas', label: 'Conta: Todas' },
              ...contas.map((c) => ({ value: c.id, label: c.nome, color: c.cor })),
            ]}
          />
          <CustomSelect
            value={tagFilter}
            onChange={setTagFilter}
            variant="compact"
            ariaLabel="Filtrar por tag"
            options={[
              { value: 'todas', label: 'Tag: Todas' },
              ...tags.map((t) => ({ value: t.id, label: t.nome, color: t.cor })),
            ]}
          />
        </div>
      )}

      {/* Grouped Transaction List */}
      <div className="space-y-4 pt-1">
        {grouped.length === 0 ? (
          <div className="rounded-[28px] border border-dashed border-[#bfd0bc] bg-white px-6 py-12 text-center">
            <p className="text-sm font-semibold text-[#3f5f4b]">Nenhum lançamento encontrado.</p>
            <p className="mt-1 text-xs text-[#7c9484]">
              Ajuste os filtros ou clique no botão + para adicionar.
            </p>
          </div>
        ) : (
          grouped.map(([dateIso, items]) => (
            <div key={dateIso} className="space-y-2">
              <h3 className="px-1 text-[11px] font-bold tracking-wider text-[#6e8d77] uppercase">
                {formatGroupHeading(dateIso, today, yesterday)}
              </h3>
              <div className="divide-y divide-[#eef3ed] overflow-hidden rounded-[26px] border border-[#e3ebe2] bg-white shadow-[0_4px_18px_rgba(18,53,36,0.04)]">
                {items.map((item) => {
                  const isEntrada = item.tipo === 'entrada'
                  const isPendente = item.status === 'pendente'
                  const cat = catMap.get(item.categoria_id)
                  const conta = contaMap.get(item.conta_id)
                  const tag = item.tag_id ? tagMap.get(item.tag_id) : undefined

                  return (
                    <div
                      key={item.id}
                      onClick={() => onEdit(item)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault()
                          onEdit(item)
                        }
                      }}
                      className={`flex items-center justify-between gap-3 px-4 py-3.5 transition hover:bg-[#f7faf6] cursor-pointer ${
                        isPendente ? 'bg-[#fbfde9]' : ''
                      }`}
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div
                          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-white shadow-xs"
                          style={{
                            backgroundColor: cat?.cor || (isEntrada ? '#123524' : '#ef4444'),
                          }}
                        >
                          {isEntrada ? (
                            <ArrowUpRight className="h-5 w-5" />
                          ) : (
                            <ArrowDownLeft className="h-5 w-5" />
                          )}
                        </div>

                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="truncate text-sm font-bold text-[#123524]">
                              {item.descricao}
                            </span>
                            {isPendente && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-[#d4f97a] px-2 py-0.5 text-[10px] font-bold text-[#123524]">
                                <Clock className="h-2.5 w-2.5" />
                                Pendente
                              </span>
                            )}
                            {item.eh_fixo && item.frequencia && (
                              <span
                                className="inline-flex items-center gap-0.5 rounded-full bg-[#e9efe8] px-1.5 py-0.5 text-[10px] font-semibold text-[#3f5f4b]"
                                title={FREQUENCIA_LABELS[item.frequencia]}
                              >
                                <Repeat className="h-2.5 w-2.5" />
                              </span>
                            )}
                          </div>
                          <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-[#6e8d77]">
                            <span className="truncate">{cat?.nome ?? 'Categoria'}</span>
                            <span>·</span>
                            <span className="truncate">{conta?.nome ?? 'Conta'}</span>
                            {tag && (
                              <span
                                className="rounded-full px-1.5 py-0.2 text-[10px] font-semibold text-white"
                                style={{ backgroundColor: tag.cor || '#123524' }}
                              >
                                {tag.nome}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-col items-end gap-1.5 shrink-0">
                        <span
                          className={`text-sm font-bold tabular-nums ${
                            isEntrada ? 'text-[#1c7c4a]' : 'text-[#123524]'
                          }`}
                        >
                          {isEntrada ? '+' : '-'}
                          {formatCurrency(item.valor)}
                        </span>

                        {isPendente && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation()
                              void onConfirm(item)
                            }}
                            className="inline-flex items-center gap-1 rounded-full bg-[#123524] px-2.5 py-1 text-[10px] font-bold text-[#d4f97a] hover:bg-[#194731] cursor-pointer"
                          >
                            <CheckCircle2 className="h-3 w-3" />
                            Confirmar
                          </button>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
