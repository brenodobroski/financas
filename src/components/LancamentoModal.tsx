import { FormEvent, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { CheckCircle2, ChevronLeft, Trash2 } from 'lucide-react'
import {
  Categoria,
  Conta,
  FREQUENCIA_LABELS,
  FrequenciaFixo,
  Lancamento,
  LancamentoInput,
  Tag,
  TipoLancamento,
} from '../types/finance'
import { todayIso } from '../utils/dates'
import { parseCurrencyInput } from '../utils/format'
import { CustomDatePicker } from './ui/CustomDatePicker'
import { CustomSelect } from './ui/CustomSelect'

interface LancamentoModalProps {
  open: boolean
  onClose: () => void
  onSave: (input: LancamentoInput, editing?: Lancamento) => Promise<void>
  onDelete?: (item: Lancamento) => Promise<void>
  onConfirm?: (item: Lancamento) => Promise<void>
  editing?: Lancamento | null
  initialTipo?: TipoLancamento
  contas: Conta[]
  categorias: Categoria[]
  tags: Tag[]
}

export function LancamentoModal({
  open,
  onClose,
  onSave,
  onDelete,
  onConfirm,
  editing,
  initialTipo = 'gasto',
  contas,
  categorias,
  tags,
}: LancamentoModalProps) {
  const [tipo, setTipo] = useState<TipoLancamento>('gasto')
  const [valorText, setValorText] = useState('')
  const [descricao, setDescricao] = useState('')
  const [dataLancamento, setDataLancamento] = useState(todayIso())
  const [ehFixo, setEhFixo] = useState(false)
  const [frequencia, setFrequencia] = useState<FrequenciaFixo>('mensal')
  const [categoriaId, setCategoriaId] = useState('')
  const [tagId, setTagId] = useState('')
  const [contaId, setContaId] = useState('')
  const [ajustarDataBase, setAjustarDataBase] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const backdropRef = useRef<HTMLDivElement>(null)
  const dialogRef = useRef<HTMLDivElement>(null)

  const categoriasDoTipo = useMemo(
    () =>
      categorias.filter(
        (c) => c.tipo === tipo && (c.ativa || c.id === editing?.categoria_id),
      ),
    [categorias, tipo, editing?.categoria_id],
  )

  const contasDisponiveis = useMemo(
    () => contas.filter((c) => c.ativa || c.id === editing?.conta_id),
    [contas, editing?.conta_id],
  )

  const tagsDisponiveis = useMemo(
    () => tags.filter((t) => t.ativa || t.id === editing?.tag_id),
    [tags, editing?.tag_id],
  )

  useEffect(() => {
    if (!open) return
    setError(null)
    setAjustarDataBase(false)

    if (editing) {
      setTipo(editing.tipo)
      setValorText(editing.valor.toFixed(2).replace('.', ','))
      setDescricao(editing.descricao)
      setDataLancamento(editing.data_lancamento)
      setEhFixo(editing.eh_fixo)
      setFrequencia(editing.frequencia ?? 'mensal')
      setCategoriaId(editing.categoria_id)
      setTagId(editing.tag_id ?? '')
      setContaId(editing.conta_id)
    } else {
      setTipo(initialTipo)
      setValorText('')
      setDescricao('')
      setDataLancamento(todayIso())
      setEhFixo(false)
      setFrequencia('mensal')
      const firstCat = categorias.find((c) => c.tipo === initialTipo && c.ativa)
      setCategoriaId(firstCat?.id ?? '')
      setTagId('')
      const firstConta = contas.find((c) => c.ativa)
      setContaId(firstConta?.id ?? '')
    }
  }, [open, editing, initialTipo, categorias, contas])

  useEffect(() => {
    if (!open) return
    const valid = categoriasDoTipo.some((c) => c.id === categoriaId)
    if (!valid) {
      setCategoriaId(categoriasDoTipo[0]?.id ?? '')
    }
  }, [tipo, categoriasDoTipo, categoriaId, open])

  // Evita rolagem da tela de trás ao arrastar sobre o fundo com blur no mobile (iOS Safari)
  useEffect(() => {
    if (!open) return
    const backdrop = backdropRef.current
    if (!backdrop) return

    function handleTouchMove(e: TouchEvent) {
      if (!dialogRef.current?.contains(e.target as Node)) {
        e.preventDefault()
      }
    }

    backdrop.addEventListener('touchmove', handleTouchMove, { passive: false })
    return () => {
      backdrop.removeEventListener('touchmove', handleTouchMove)
    }
  }, [open])

  const showAdjustFutureCheckbox =
    Boolean(editing) &&
    editing!.eh_fixo &&
    ehFixo &&
    (frequencia === 'mensal' || frequencia === 'semanal') &&
    dataLancamento !== editing!.data_lancamento

  if (!open) return null

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)

    const valor = parseCurrencyInput(valorText)
    if (!Number.isFinite(valor) || valor <= 0) {
      setError('Informe um valor válido maior que zero.')
      return
    }
    if (!descricao.trim()) {
      setError('Informe uma descrição.')
      return
    }
    if (!categoriaId) {
      setError('Selecione uma categoria (ou crie em Ajustes).')
      return
    }
    if (!contaId) {
      setError('Selecione uma conta (ou crie em Ajustes).')
      return
    }

    setSaving(true)
    try {
      await onSave(
        {
          tipo,
          valor,
          descricao: descricao.trim(),
          data_lancamento: dataLancamento,
          eh_fixo: ehFixo,
          frequencia: ehFixo ? frequencia : null,
          categoria_id: categoriaId,
          tag_id: tagId || null,
          conta_id: contaId,
          ajustar_data_base: showAdjustFutureCheckbox ? ajustarDataBase : false,
        },
        editing ?? undefined,
      )
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar lançamento.')
    } finally {
      setSaving(false)
    }
  }

  return createPortal(
    <div
      ref={backdropRef}
      className="animate-backdrop-in fixed inset-0 z-[100] flex items-end justify-center overflow-hidden overscroll-none bg-[#0a2016]/45 backdrop-blur-[2px] sm:items-center sm:p-4"
    >
      <div
        ref={dialogRef}
        className="animate-scale-in flex max-h-[92vh] w-full max-w-md sm:max-w-2xl flex-col rounded-t-[28px] bg-[#f3f7f2] sm:rounded-2xl sm:bg-white sm:border sm:border-[#e4ece4] shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-5 pt-5 pb-3 sm:px-6 sm:py-4 sm:border-b sm:border-[#eef2ee]">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#123524] shadow-xs transition hover:bg-[#e9efe8] sm:hidden cursor-pointer"
              aria-label="Voltar"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-[#102418]">
                {editing ? 'Editar lançamento' : tipo === 'gasto' ? 'Novo gasto' : 'Nova entrada'}
              </h2>
              <p className="hidden sm:block text-xs text-[#6f8375]">
                Preencha os dados para registrar sua movimentação.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="hidden sm:flex h-8 w-8 items-center justify-center rounded-lg text-[#6f8375] hover:bg-[#f2f6f2] hover:text-[#102418] transition cursor-pointer"
            aria-label="Fechar"
          >
            ✕
          </button>
        </div>

        {/* Form body — clean 2-col desktop layout, no scrollbar needed on desktop */}
        <form
          onSubmit={handleSubmit}
          className="overflow-y-auto overscroll-contain sm:overflow-visible px-5 pb-6 pt-1 sm:p-6 space-y-4"
        >
          {/* 1. Tipo: Gasto ou Entrada */}
          <div className="grid grid-cols-2 rounded-full sm:rounded-xl bg-[#e5ede4] sm:bg-[#f2f6f2] p-1 sm:max-w-xs">
            <button
              type="button"
              onClick={() => setTipo('gasto')}
              className={`rounded-full sm:rounded-lg py-2 text-xs sm:text-sm font-bold transition cursor-pointer ${
                tipo === 'gasto'
                  ? 'bg-white text-[#102418] shadow-xs'
                  : 'text-[#5b7563] hover:text-[#102418]'
              }`}
            >
              Gasto
            </button>
            <button
              type="button"
              onClick={() => setTipo('entrada')}
              className={`rounded-full sm:rounded-lg py-2 text-xs sm:text-sm font-bold transition cursor-pointer ${
                tipo === 'entrada'
                  ? 'bg-white text-[#102418] shadow-xs'
                  : 'text-[#5b7563] hover:text-[#102418]'
              }`}
            >
              Entrada
            </button>
          </div>

          {/* 2. Valor + 3. Descrição */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-12 sm:items-end">
            <div className="rounded-[20px] sm:rounded-xl border border-[#e0e8df] bg-white sm:bg-[#f8faf8] px-4 py-3 text-center sm:text-left sm:col-span-5">
              <label
                htmlFor="lanc-valor"
                className="block text-[10px] font-bold tracking-widest text-[#6e8d77] uppercase"
              >
                Valor · BRL
              </label>
              <div className="mt-0.5 flex items-center justify-center sm:justify-start gap-1">
                <span className="text-xl font-semibold text-[#7c9484]">R$</span>
                <input
                  id="lanc-valor"
                  type="text"
                  inputMode="decimal"
                  required
                  autoFocus={!editing}
                  value={valorText}
                  onChange={(e) => setValorText(e.target.value)}
                  placeholder="0,00"
                  className="w-full max-w-[160px] bg-transparent text-center sm:text-left text-2xl sm:text-3xl font-semibold tabular-nums tracking-tight text-[#102418] placeholder:text-[#cbd6cc] outline-none"
                />
              </div>
            </div>

            <div className="sm:col-span-7">
              <label htmlFor="lanc-desc" className="mb-1.5 block text-xs font-semibold text-[#3f5f4b]">
                Descrição
              </label>
              <input
                id="lanc-desc"
                type="text"
                required
                value={descricao}
                onChange={(e) => setDescricao(e.target.value)}
                placeholder="Ex.: Supermercado, Aluguel, Salário..."
                className="w-full rounded-2xl sm:rounded-xl border border-[#e0e8df] bg-white px-4 py-3 text-sm font-medium text-[#102418] placeholder:text-[#8aa091] outline-none focus:border-[#123524]"
              />
            </div>
          </div>

          {/* 4. Data + 5. Lançamento fixo */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:items-start">
            <div>
              <span className="mb-1.5 block text-xs font-semibold text-[#3f5f4b]">Data</span>
              <CustomDatePicker value={dataLancamento} onChange={setDataLancamento} />
              {showAdjustFutureCheckbox && (
                <label className="mt-2.5 flex items-start gap-2.5 rounded-xl border border-[#d4f97a] bg-[#eef9d5] px-3 py-2 text-xs font-medium text-[#123524] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={ajustarDataBase}
                    onChange={(e) => setAjustarDataBase(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded accent-[#123524]"
                  />
                  <span>Ajustar esse dia para os movimentos futuros</span>
                </label>
              )}
            </div>

            <div>
              <span className="hidden sm:block mb-1.5 text-xs font-semibold text-[#3f5f4b]">
                Recorrência
              </span>
              <div className="space-y-2.5 rounded-2xl sm:rounded-xl border border-[#e0e8df] bg-white px-4 py-3">
                <label className="flex items-center justify-between gap-2.5 cursor-pointer">
                  <span className="text-sm font-semibold text-[#102418]">Lançamento fixo</span>
                  <input
                    type="checkbox"
                    checked={ehFixo}
                    onChange={(e) => setEhFixo(e.target.checked)}
                    className="h-4.5 w-4.5 rounded accent-[#123524]"
                  />
                </label>

                {ehFixo && (
                  <div className="space-y-1.5 border-t border-[#eef3ed] pt-2.5">
                    <span className="block text-[11px] font-semibold text-[#5b7563]">
                      Frequência de repetição
                    </span>
                    <CustomSelect
                      value={frequencia}
                      onChange={(v) => setFrequencia(v as FrequenciaFixo)}
                      options={(Object.keys(FREQUENCIA_LABELS) as FrequenciaFixo[]).map((key) => ({
                        value: key,
                        label: FREQUENCIA_LABELS[key],
                      }))}
                      variant="compact"
                    />
                    {!editing && (
                      <p className="text-[11px] text-[#6e8d77]">
                        Entra sempre como <strong className="text-[#102418]">pendente</strong> até você confirmar.
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* 6. Categoria + 7. Tag + 8. Conta */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <span className="mb-1.5 block text-xs font-semibold text-[#3f5f4b]">Categoria</span>
              <CustomSelect
                value={categoriaId}
                onChange={setCategoriaId}
                placeholder="Selecionar"
                options={categoriasDoTipo.map((c) => ({
                  value: c.id,
                  label: c.nome + (!c.ativa ? ' (arquivada)' : ''),
                  color: c.cor,
                }))}
              />
            </div>

            <div>
              <span className="mb-1.5 block text-xs font-semibold text-[#3f5f4b]">
                Tag <span className="font-normal text-[#7c9484]">(opcional)</span>
              </span>
              <CustomSelect
                value={tagId}
                onChange={setTagId}
                placeholder="Sem tag"
                options={[
                  { value: '', label: 'Sem tag' },
                  ...tagsDisponiveis.map((t) => ({
                    value: t.id,
                    label: t.nome + (!t.ativa ? ' (arquivada)' : ''),
                    color: t.cor,
                  })),
                ]}
              />
            </div>

            <div>
              <span className="mb-1.5 block text-xs font-semibold text-[#3f5f4b]">Conta</span>
              <CustomSelect
                value={contaId}
                onChange={setContaId}
                placeholder="Selecionar"
                options={contasDisponiveis.map((c) => ({
                  value: c.id,
                  label: c.nome + (!c.ativa ? ' (arquivada)' : ''),
                  color: c.cor,
                }))}
              />
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}

          {editing && editing.status === 'pendente' && onConfirm && (
            <button
              type="button"
              onClick={async () => {
                setSaving(true)
                try {
                  await onConfirm(editing)
                  onClose()
                } finally {
                  setSaving(false)
                }
              }}
              disabled={saving}
              className="flex w-full items-center justify-center gap-2 rounded-full sm:rounded-xl border border-[#b9e169] bg-[#e9f7c9] px-4 py-2.5 text-xs font-bold text-[#102418] hover:bg-[#d4f97a] cursor-pointer"
            >
              <CheckCircle2 className="h-4 w-4" />
              {editing.tipo === 'entrada' ? 'Confirmar recebimento' : 'Confirmar pagamento'}
            </button>
          )}

          {/* 9. Actions */}
          <div className="flex items-center justify-end gap-2.5 pt-2 sm:border-t sm:border-[#eef2ee] sm:pt-4">
            {editing && onDelete && (
              <button
                type="button"
                onClick={async () => {
                  if (!window.confirm('Excluir este lançamento?')) return
                  setSaving(true)
                  try {
                    await onDelete(editing)
                    onClose()
                  } finally {
                    setSaving(false)
                  }
                }}
                disabled={saving}
                className="flex h-11 w-11 sm:w-auto sm:px-3.5 shrink-0 items-center justify-center gap-1.5 rounded-full sm:rounded-xl border border-rose-200 bg-white text-rose-600 text-xs font-semibold hover:bg-rose-50 cursor-pointer mr-auto"
                title="Excluir lançamento"
              >
                <Trash2 className="h-4 w-4" />
                <span className="hidden sm:inline">Excluir</span>
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="hidden sm:inline-flex items-center justify-center rounded-xl border border-[#dce4dc] bg-white px-4 py-2.5 text-xs font-semibold text-[#55695c] hover:bg-[#f2f6f2] cursor-pointer"
            >
              Cancelar
            </button>

            <button
              type="submit"
              disabled={saving}
              className="flex-1 sm:flex-none rounded-full sm:rounded-xl bg-[#123524] sm:bg-[#b6f47e] px-6 py-3 sm:py-2.5 text-sm sm:text-xs font-bold text-white sm:text-[#102418] shadow-xs transition hover:bg-[#194731] sm:hover:bg-[#a6ec68] disabled:opacity-60 cursor-pointer"
            >
              {saving ? 'Salvando...' : editing ? 'Salvar alterações' : 'Lançar'}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  )
}