import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Check,
  ChevronLeft,
  FolderOpen,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  TrendingDown,
  TrendingUp,
} from 'lucide-react'
import { Categoria, Lancamento, TipoLancamento } from '../types/finance'
import { CategoryIcon } from '../utils/categoryIcons'
import { monthKeyFromIso, todayIso } from '../utils/dates'
import { formatCurrency, formatPercent, parseCurrencyInput } from '../utils/format'
import { ConfirmDialog } from './ui/ConfirmDialog'
import { CustomSelect } from './ui/CustomSelect'

interface SimuladorViewProps {
  userId: string
  lancamentos: Lancamento[]
  categorias: Categoria[]
  onBack?: () => void
}

interface SimItemDraft {
  id: string
  descricao: string
  valorText: string
  categoria_id: string
}

interface SavedSimulation {
  id: string
  nome: string
  savedAt: string
  entradas: SimItemDraft[]
  gastos: SimItemDraft[]
}

function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}

function parsePositiveCurrency(raw: string): number {
  const num = parseCurrencyInput(raw)
  return Number.isFinite(num) && num > 0 ? num : 0
}

function storageKeyFor(userId: string): string {
  return `financas_simulacoes_v1_${userId}`
}

function readSavedSimulations(userId: string): SavedSimulation[] {
  try {
    const raw = localStorage.getItem(storageKeyFor(userId))
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed as SavedSimulation[]
  } catch {
    return []
  }
}

function writeSavedSimulations(userId: string, list: SavedSimulation[]) {
  try {
    localStorage.setItem(storageKeyFor(userId), JSON.stringify(list))
  } catch {
    // Ignora caso o armazenamento local esteja indisponível
  }
}

function formatSavedAt(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function SimuladorView({ userId, lancamentos, categorias, onBack }: SimuladorViewProps) {
  const [loadedId, setLoadedId] = useState<string | null>(null)
  const [entradas, setEntradas] = useState<SimItemDraft[]>([])
  const [gastos, setGastos] = useState<SimItemDraft[]>([])

  // Campos de adição rápida
  const [newTipo, setNewTipo] = useState<TipoLancamento>('gasto')
  const [newDesc, setNewDesc] = useState('')
  const [newValor, setNewValor] = useState('')
  const [newCatId, setNewCatId] = useState('')
  const [formErr, setFormErr] = useState<string | null>(null)

  // Sticky top bar quando o hero sai da tela
  const heroRef = useRef<HTMLElement | null>(null)
  const [isHeroScrolled, setIsHeroScrolled] = useState(false)

  // Simulações salvas
  const [savedList, setSavedList] = useState<SavedSimulation[]>(() => readSavedSimulations(userId))
  const [justSaved, setJustSaved] = useState(false)
  const savedTimerRef = useRef<number | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<SavedSimulation | null>(null)

  useEffect(() => {
    setSavedList(readSavedSimulations(userId))
  }, [userId])

  useEffect(() => {
    const el = heroRef.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsHeroScrolled(!entry.isIntersecting && entry.boundingClientRect.top < 0)
      },
      { threshold: 0 },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    return () => {
      if (savedTimerRef.current !== null) {
        window.clearTimeout(savedTimerRef.current)
      }
    }
  }, [])

  const catMap = useMemo(() => new Map(categorias.map((c) => [c.id, c])), [categorias])

  const newCatOptions = useMemo(() => {
    const filtered = categorias.filter((c) => c.tipo === newTipo && c.ativa)
    return [
      { value: '', label: 'Sem categoria' },
      ...filtered.map((c) => ({
        value: c.id,
        label: c.nome,
        color: c.cor,
        icon: c.icone ?? undefined,
      })),
    ]
  }, [categorias, newTipo])

  const hasItems = entradas.length > 0 || gastos.length > 0

  // Totais da simulação
  const totals = useMemo(() => {
    const totalEntradas = entradas.reduce((sum, item) => sum + parsePositiveCurrency(item.valorText), 0)
    const totalGastos = gastos.reduce((sum, item) => sum + parsePositiveCurrency(item.valorText), 0)
    const diferenca = totalEntradas - totalGastos
    const pctSobrou = totalEntradas > 0 ? (diferenca / totalEntradas) * 100 : null
    const pctComprometido = totalEntradas > 0 ? (totalGastos / totalEntradas) * 100 : null
    return { totalEntradas, totalGastos, diferenca, pctSobrou, pctComprometido }
  }, [entradas, gastos])

  // Média real (apenas lançamentos confirmados) exibida abaixo do campo Valor
  const addAverageInfo = useMemo(() => {
    const today = todayIso()
    const confirmedOfType = lancamentos.filter(
      (l) => l.status === 'confirmado' && l.tipo === newTipo && l.data_lancamento <= today,
    )
    const activeMonths = new Set<string>()
    const catMonths = new Set<string>()
    let totalAll = 0
    let catTotal = 0

    for (const l of confirmedOfType) {
      const mk = monthKeyFromIso(l.data_lancamento)
      activeMonths.add(mk)
      totalAll += l.valor
      if (newCatId && l.categoria_id === newCatId) {
        catTotal += l.valor
        catMonths.add(mk)
      }
    }

    const monthCount = activeMonths.size
    if (monthCount === 0) return null

    if (newCatId) {
      if (catTotal === 0) {
        return {
          label: 'Sem média confirmada',
          meta: '',
          value: null as number | null,
        }
      }
      const media = catTotal / monthCount
      return {
        label: `Média: ${formatCurrency(media)}/mês`,
        meta: `${catMonths.size}/${monthCount}m`,
        value: Number(media.toFixed(2)),
      }
    }

    const mediaGeral = totalAll / monthCount
    return {
      label: `Média: ${formatCurrency(mediaGeral)}/mês`,
      meta: `${monthCount}m`,
      value: Number(mediaGeral.toFixed(2)),
    }
  }, [lancamentos, newTipo, newCatId])

  // === Ações ===
  function handleAddItem() {
    setFormErr(null)
    const valorNum = parsePositiveCurrency(newValor)
    if (valorNum <= 0) {
      setFormErr('Informe um valor válido maior que zero.')
      return
    }
    const cat = newCatId ? catMap.get(newCatId) : null
    const desc = newDesc.trim() || cat?.nome || (newTipo === 'entrada' ? 'Entrada' : 'Gasto')

    const item: SimItemDraft = {
      id: createId(),
      descricao: desc,
      valorText: valorNum.toFixed(2).replace('.', ','),
      categoria_id: newCatId,
    }

    if (newTipo === 'entrada') {
      setEntradas((prev) => [...prev, item])
    } else {
      setGastos((prev) => [...prev, item])
    }
    setNewDesc('')
    setNewValor('')
    setJustSaved(false)
  }

  function updateItem(
    tipo: TipoLancamento,
    id: string,
    patch: Partial<Pick<SimItemDraft, 'descricao' | 'valorText'>>,
  ) {
    const updater = (prev: SimItemDraft[]) =>
      prev.map((item) => (item.id === id ? { ...item, ...patch } : item))
    if (tipo === 'entrada') setEntradas(updater)
    else setGastos(updater)
    setJustSaved(false)
  }

  function removeItem(tipo: TipoLancamento, id: string) {
    const updater = (prev: SimItemDraft[]) => prev.filter((item) => item.id !== id)
    if (tipo === 'entrada') setEntradas(updater)
    else setGastos(updater)
    setJustSaved(false)
  }

  function handleSaveSimulation() {
    if (!hasItems) return
    const now = new Date()
    const nowIso = now.toISOString()
    const existing = loadedId ? savedList.find((s) => s.id === loadedId) : null
    const targetId = existing ? existing.id : createId()
    const nome =
      existing?.nome ??
      `Simulação ${now.toLocaleDateString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
      })} ${now.toLocaleTimeString('pt-BR', {
        hour: '2-digit',
        minute: '2-digit',
      })}`

    const record: SavedSimulation = {
      id: targetId,
      nome,
      savedAt: nowIso,
      entradas,
      gastos,
    }

    const nextList = [record, ...savedList.filter((s) => s.id !== targetId)]
    setSavedList(nextList)
    writeSavedSimulations(userId, nextList)
    setLoadedId(targetId)
    setJustSaved(true)
    if (savedTimerRef.current !== null) window.clearTimeout(savedTimerRef.current)
    savedTimerRef.current = window.setTimeout(() => setJustSaved(false), 2000)
  }

  function handleLoadSimulation(sim: SavedSimulation) {
    setLoadedId(sim.id)
    setEntradas(sim.entradas)
    setGastos(sim.gastos)
    setJustSaved(false)
  }

  function handleResetDraft() {
    setLoadedId(null)
    setEntradas([])
    setGastos([])
    setJustSaved(false)
    setFormErr(null)
  }

  function handleDeleteSaved(sim: SavedSimulation) {
    const nextList = savedList.filter((s) => s.id !== sim.id)
    setSavedList(nextList)
    writeSavedSimulations(userId, nextList)
    if (loadedId === sim.id) setLoadedId(null)
    setDeleteTarget(null)
  }

  const pctBadgeText =
    totals.pctSobrou === null
      ? '—'
      : totals.pctSobrou >= 0
        ? formatPercent(totals.pctSobrou)
        : `-${formatPercent(Math.abs(totals.pctSobrou))}`

  return (
    <div className="space-y-5 px-4 pt-5 pb-6 md:px-0 md:pt-0">
      {/* Barra compacta fixa no topo quando rolar para baixo (somente Previsão de sobra + %) */}
      <div className="sticky top-0 z-30 h-0 overflow-visible pointer-events-none">
        <div
          aria-hidden={!isHeroScrolled}
          className={`pt-[max(0.5rem,env(safe-area-inset-top))] transition-all duration-200 ${
            isHeroScrolled
              ? 'opacity-100 translate-y-0 pointer-events-auto'
              : 'opacity-0 -translate-y-3 pointer-events-none'
          }`}
        >
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#24573e] bg-[#123524]/95 px-4 py-2.5 text-white shadow-[0_10px_24px_rgba(18,53,36,0.28)] backdrop-blur-md">
            <div className="min-w-0">
              <p className="text-[10px] font-bold tracking-wider text-[#b6d7c1] uppercase leading-none">
                {totals.diferenca >= 0 ? 'Previsão de sobra' : 'Previsão de déficit'}
              </p>
              <p
                className={`mt-1 text-lg font-bold tabular-nums leading-none ${
                  totals.diferenca >= 0 ? 'text-[#d4f97a]' : 'text-rose-300'
                }`}
              >
                {formatCurrency(totals.diferenca)}
              </p>
            </div>
            <span
              className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold tabular-nums ${
                totals.pctSobrou === null
                  ? 'bg-white/10 text-[#d2e4d8]'
                  : totals.pctSobrou >= 0
                    ? 'bg-[#d4f97a] text-[#123524]'
                    : 'bg-rose-400/20 text-rose-200'
              }`}
            >
              {pctBadgeText}
            </span>
          </div>
        </div>
      </div>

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
              Simulador
            </h2>
            <p className="hidden md:block text-xs text-[#6e8d77]">
              Monte cenários para o mês usando suas médias reais de lançamentos confirmados
            </p>
          </div>
        </div>
      </div>

      {/* Hero resultado + apenas ícone de salvar */}
      <section
        ref={heroRef}
        className="rounded-[24px] border border-[#dce6db] bg-gradient-to-br from-[#123524] to-[#1d4f37] p-5 text-white shadow-[0_10px_28px_rgba(18,53,36,0.18)] space-y-4"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-bold tracking-widest text-[#b6d7c1] uppercase">
              {totals.diferenca >= 0 ? 'Previsão de sobra' : 'Previsão de déficit'}
            </p>
            <div className="mt-1 flex flex-wrap items-baseline gap-2.5">
              <span
                className={`text-3xl font-semibold tabular-nums tracking-tight md:text-4xl ${
                  totals.diferenca >= 0 ? 'text-[#d4f97a]' : 'text-rose-300'
                }`}
              >
                {formatCurrency(totals.diferenca)}
              </span>
              {totals.pctSobrou !== null && (
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-bold tabular-nums ${
                    totals.pctSobrou >= 0
                      ? 'bg-[#d4f97a]/15 text-[#d4f97a]'
                      : 'bg-rose-400/20 text-rose-200'
                  }`}
                >
                  {pctBadgeText}
                </span>
              )}
            </div>
            <p className="mt-1 text-xs font-medium text-[#d2e4d8]">
              {totals.pctSobrou === null
                ? 'Adicione uma entrada para calcular a % que sobrou.'
                : totals.pctSobrou >= 0
                  ? `${formatPercent(totals.pctSobrou)} do ganho simulado sobrou`
                  : `Gastos superam os ganhos em ${formatPercent(Math.abs(totals.pctSobrou))}`}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {hasItems && (
              <button
                type="button"
                onClick={handleResetDraft}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-white/10 text-[#d2e4d8] transition hover:bg-white/20 cursor-pointer"
                title="Limpar simulação"
                aria-label="Limpar simulação"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            )}
            <button
              type="button"
              disabled={!hasItems}
              onClick={handleSaveSimulation}
              className={`flex h-9 w-9 items-center justify-center rounded-full transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                justSaved
                  ? 'bg-[#d4f97a] text-[#123524]'
                  : 'border border-white/20 bg-white/15 text-[#d4f97a] hover:bg-[#d4f97a] hover:text-[#123524]'
              }`}
              title={justSaved ? 'Simulação salva!' : 'Salvar simulação'}
              aria-label="Salvar simulação"
            >
              {justSaved ? <Check className="h-4 w-4" /> : <Save className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div className="rounded-2xl bg-white/10 px-3.5 py-2 backdrop-blur-xs">
            <p className="flex items-center gap-1 text-[10px] font-semibold text-[#c5e0cd] uppercase">
              <TrendingUp className="h-3 w-3" />
              Entradas
            </p>
            <p className="mt-0.5 text-sm font-bold tabular-nums text-white">
              {formatCurrency(totals.totalEntradas)}
            </p>
          </div>
          <div className="rounded-2xl bg-white/10 px-3.5 py-2 backdrop-blur-xs">
            <p className="flex items-center gap-1 text-[10px] font-semibold text-[#c5e0cd] uppercase">
              <TrendingDown className="h-3 w-3" />
              Gastos
            </p>
            <p className="mt-0.5 text-sm font-bold tabular-nums text-white">
              {formatCurrency(totals.totalGastos)}
            </p>
          </div>
        </div>

        {/* Barra de comprometimento */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px] font-semibold text-[#d2e4d8]">
            <span>Comprometimento da renda</span>
            <span className="tabular-nums">
              {totals.pctComprometido === null ? '—' : formatPercent(totals.pctComprometido)}
            </span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/15">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                totals.pctComprometido !== null && totals.pctComprometido > 100
                  ? 'bg-rose-400'
                  : 'bg-[#d4f97a]'
              }`}
              style={{
                width: `${
                  totals.pctComprometido === null
                    ? 0
                    : Math.min(Math.max(totals.pctComprometido, 0), 100)
                }%`,
              }}
            />
          </div>
        </div>
      </section>

      {/* Adicionar item (com média discreta embaixo do valor) */}
      <section className="rounded-[24px] border border-[#e0e8df] bg-white p-4 sm:p-5 shadow-[0_4px_20px_rgba(18,53,36,0.04)] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-[#123524]">Adicionar à simulação</h3>
          <div className="grid grid-cols-2 rounded-full bg-[#e6ede5] p-1 w-44">
            {(
              [
                { key: 'gasto', label: 'Gasto' },
                { key: 'entrada', label: 'Entrada' },
              ] as const
            ).map(({ key, label }) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setNewTipo(key)
                  setNewCatId('')
                }}
                className={`rounded-full py-1.5 text-xs font-bold transition cursor-pointer ${
                  newTipo === key
                    ? 'bg-white text-[#123524] shadow-xs'
                    : 'text-[#5b7563] hover:text-[#123524]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12 sm:items-start">
          <input
            type="text"
            value={newDesc}
            onChange={(e) => setNewDesc(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                handleAddItem()
              }
            }}
            placeholder={newTipo === 'entrada' ? 'Ex.: Salário' : 'Ex.: Aluguel, Mercado'}
            className="rounded-2xl border border-[#e0e8df] bg-[#f8faf8] px-3.5 py-2.5 text-sm text-[#123524] outline-none focus:border-[#123524] focus:bg-white sm:col-span-5"
          />
          <CustomSelect
            value={newCatId}
            onChange={setNewCatId}
            options={newCatOptions}
            variant="field"
            className="sm:col-span-4"
            buttonClassName="py-2.5"
            placeholder="Categoria"
          />
          <div className="sm:col-span-3 space-y-1">
            <input
              type="text"
              inputMode="decimal"
              value={newValor}
              onChange={(e) => setNewValor(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  handleAddItem()
                }
              }}
              placeholder="0,00"
              className="w-full rounded-2xl border border-[#e0e8df] bg-[#f8faf8] px-3.5 py-2.5 text-sm font-semibold tabular-nums text-[#123524] outline-none focus:border-[#123524] focus:bg-white"
            />
            {addAverageInfo &&
              (addAverageInfo.value !== null ? (
                <button
                  type="button"
                  onClick={() => setNewValor(addAverageInfo.value!.toFixed(2).replace('.', ','))}
                  className="block w-full truncate px-1 text-left sm:text-right text-[11px] font-medium text-[#5b7563] transition hover:text-[#123524] cursor-pointer"
                  title="Toque para preencher com a média"
                >
                  {addAverageInfo.label}
                  {addAverageInfo.meta ? ` (${addAverageInfo.meta})` : ''}
                </button>
              ) : (
                <p className="truncate px-1 text-left sm:text-right text-[11px] text-[#8aa091]">
                  {addAverageInfo.label}
                </p>
              ))}
          </div>
        </div>

        {formErr && <p className="text-xs font-medium text-rose-700">{formErr}</p>}

        <div className="flex justify-end">
          <button
            type="button"
            onClick={handleAddItem}
            className="flex items-center gap-1.5 rounded-full bg-[#123524] px-4 py-2 text-xs font-bold text-[#d4f97a] hover:bg-[#194731] cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Adicionar {newTipo === 'entrada' ? 'entrada' : 'gasto'}
          </button>
        </div>
      </section>

      {/* Listas lado a lado no desktop; empilhadas no celular com lixeira sempre ao lado do valor */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {(
          [
            {
              tipo: 'entrada' as TipoLancamento,
              title: 'Entradas simuladas',
              items: entradas,
              total: totals.totalEntradas,
              emptyText: 'Nenhuma entrada adicionada ainda.',
            },
            {
              tipo: 'gasto' as TipoLancamento,
              title: 'Gastos simulados',
              items: gastos,
              total: totals.totalGastos,
              emptyText: 'Nenhum gasto adicionado ainda.',
            },
          ] as const
        ).map((section) => (
          <section
            key={section.tipo}
            className="rounded-[24px] border border-[#e0e8df] bg-white p-4 sm:p-5 shadow-[0_4px_20px_rgba(18,53,36,0.04)] space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[#123524]">{section.title}</h3>
              <span
                className={`text-sm font-bold tabular-nums ${
                  section.tipo === 'entrada' ? 'text-[#1c7c4a]' : 'text-[#123524]'
                }`}
              >
                {formatCurrency(section.total)}
              </span>
            </div>

            {section.items.length === 0 ? (
              <p className="py-4 text-center text-xs text-[#6e8d77]">{section.emptyText}</p>
            ) : (
              <div className="space-y-2">
                {section.items.map((item) => {
                  const cat = item.categoria_id ? catMap.get(item.categoria_id) : null
                  return (
                    <div
                      key={item.id}
                      className="flex flex-nowrap items-center gap-1.5 sm:gap-2 rounded-2xl bg-[#f3f7f2] px-2.5 py-2"
                    >
                      <span
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white"
                        style={{
                          backgroundColor:
                            cat?.cor || (section.tipo === 'entrada' ? '#1c7c4a' : '#123524'),
                        }}
                      >
                        <CategoryIcon name={cat?.icone} className="h-4 w-4" />
                      </span>
                      <input
                        type="text"
                        value={item.descricao}
                        onChange={(e) =>
                          updateItem(section.tipo, item.id, { descricao: e.target.value })
                        }
                        aria-label="Descrição"
                        className="min-w-0 flex-1 bg-transparent text-xs font-bold text-[#123524] outline-none"
                      />
                      <div className="flex shrink-0 items-center gap-1 rounded-xl border border-[#dce4dc] bg-white px-2 py-1.5">
                        <span className="text-[11px] font-semibold text-[#7c9484]">R$</span>
                        <input
                          type="text"
                          inputMode="decimal"
                          value={item.valorText}
                          onChange={(e) =>
                            updateItem(section.tipo, item.id, { valorText: e.target.value })
                          }
                          aria-label="Valor"
                          className="w-[68px] sm:w-20 bg-transparent text-right text-xs font-bold tabular-nums text-[#123524] outline-none"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => removeItem(section.tipo, item.id)}
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#6e8d77] transition hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                        title="Remover"
                        aria-label="Remover item"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  )
                })}
              </div>
            )}
          </section>
        ))}
      </div>

      {/* Simulações salvas (discreto, aparece só se houver alguma salva) */}
      {savedList.length > 0 && (
        <section className="rounded-[24px] border border-[#e0e8df] bg-white p-4 sm:p-5 shadow-[0_4px_20px_rgba(18,53,36,0.04)] space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-[#123524]">Simulações salvas</h3>
            <span className="text-xs font-semibold text-[#6e8d77]">{savedList.length}</span>
          </div>

          <div className="space-y-2">
            {savedList.map((sim) => {
              const inc = sim.entradas.reduce((s, i) => s + parsePositiveCurrency(i.valorText), 0)
              const exp = sim.gastos.reduce((s, i) => s + parsePositiveCurrency(i.valorText), 0)
              const diff = inc - exp
              const isActive = loadedId === sim.id

              return (
                <div
                  key={sim.id}
                  className={`flex flex-nowrap items-center justify-between gap-2 rounded-2xl border px-3 py-2.5 transition ${
                    isActive
                      ? 'border-[#123524] bg-[#f3f7f2]'
                      : 'border-[#e0e8df] bg-[#fafcfa]'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-bold text-[#123524]">{sim.nome}</p>
                    <p className="truncate text-[11px] tabular-nums text-[#6e8d77]">
                      {formatSavedAt(sim.savedAt)} ·{' '}
                      <span className={diff >= 0 ? 'text-[#1c7c4a] font-semibold' : 'text-rose-700 font-semibold'}>
                        {formatCurrency(diff)}
                      </span>
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleLoadSimulation(sim)}
                      className="flex h-8 w-8 items-center justify-center rounded-full bg-[#123524] text-[#d4f97a] hover:bg-[#194731] cursor-pointer"
                      title="Carregar"
                      aria-label="Carregar simulação"
                    >
                      <FolderOpen className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(sim)}
                      className="flex h-8 w-8 items-center justify-center rounded-full text-[#6e8d77] hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                      title="Excluir"
                      aria-label="Excluir simulação"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        </section>
      )}

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Excluir simulação salva?"
        description={
          deleteTarget
            ? `Tem certeza que deseja excluir "${deleteTarget.nome}"?`
            : 'Essa ação não pode ser desfeita.'
        }
        confirmLabel="Excluir"
        cancelLabel="Cancelar"
        variant="danger"
        onConfirm={() => {
          if (deleteTarget) handleDeleteSaved(deleteTarget)
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  )
}