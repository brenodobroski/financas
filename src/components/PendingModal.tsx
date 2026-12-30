import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Bell, CalendarClock, CheckCircle2, X } from 'lucide-react'
import { Categoria, Conta, FREQUENCIA_LABELS, Lancamento } from '../types/finance'
import { CategoryIcon } from '../utils/categoryIcons'
import { addDaysIso, formatDateBR, todayIso } from '../utils/dates'
import { formatCurrency } from '../utils/format'
import { CustomDatePicker } from './ui/CustomDatePicker'

interface PendingModalProps {
  open: boolean
  onClose: () => void
  items: Lancamento[]
  contas: Conta[]
  categorias: Categoria[]
  onConfirm: (item: Lancamento) => Promise<void>
  onPostpone: (item: Lancamento, newDate: string, adjustFuture: boolean) => Promise<void>
}

export function PendingModal({
  open,
  onClose,
  items,
  contas,
  categorias,
  onConfirm,
  onPostpone,
}: PendingModalProps) {
  const [postponingId, setPostponingId] = useState<string | null>(null)
  const [customDate, setCustomDate] = useState<string>(addDaysIso(todayIso(), 1))
  const [showDatePicker, setShowDatePicker] = useState(false)
  const [adjustFuture, setAdjustFuture] = useState(false)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  const backdropRef = useRef<HTMLDivElement>(null)
  const dialogRef = useRef<HTMLDivElement>(null)
  const isVisible = open && items.length > 0

  useEffect(() => {
    if (!open) return
    setActionError(null)
  }, [open])

  // Evita rolagem da tela de trás ao arrastar sobre o fundo com blur no mobile
  useEffect(() => {
    if (!isVisible) return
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
  }, [isVisible])

  if (!isVisible) return null

  const contaMap = new Map(contas.map((c) => [c.id, c.nome]))
  const catMap = new Map(categorias.map((c) => [c.id, c]))
  const today = todayIso()

  function startPostpone(item: Lancamento) {
    setActionError(null)
    setPostponingId(item.id)
    setCustomDate(addDaysIso(today, 1))
    setShowDatePicker(false)
    setAdjustFuture(false)
  }

  async function applyPostpone(item: Lancamento, targetDate: string) {
    setBusyId(item.id)
    setActionError(null)
    try {
      const canAdjust =
        item.eh_fixo && (item.frequencia === 'mensal' || item.frequencia === 'semanal')
      await onPostpone(item, targetDate, canAdjust ? adjustFuture : false)
      setPostponingId(null)
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Erro ao adiar lançamento.')
    } finally {
      setBusyId(null)
    }
  }

  async function applyConfirm(item: Lancamento) {
    setBusyId(item.id)
    setActionError(null)
    try {
      await onConfirm(item)
      if (postponingId === item.id) setPostponingId(null)
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Erro ao confirmar lançamento.')
    } finally {
      setBusyId(null)
    }
  }

  return createPortal(
    <div
      ref={backdropRef}
      className="animate-backdrop-in fixed inset-0 z-[100] flex items-end justify-center overflow-hidden overscroll-none bg-[#0a2016]/55 backdrop-blur-[2px] sm:items-center sm:p-4"
    >
      <div
        ref={dialogRef}
        className="animate-scale-in flex max-h-[90dvh] w-full max-w-lg flex-col rounded-t-[28px] bg-[#f3f7f2] shadow-2xl sm:rounded-[28px]"
      >
        <div className="flex items-center justify-between px-5 pt-5 pb-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#d4f97a] text-[#123524]">
              <Bell className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#123524]">Pendências para confirmar</h2>
              <p className="text-xs text-[#6e8d77]">
                {items.length} {items.length === 1 ? 'item aguardando' : 'itens aguardando'} confirmação
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#5b7563] hover:text-[#123524] cursor-pointer"
            aria-label="Fechar"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        <div className="overflow-y-auto overscroll-contain px-5 pb-safe-modal space-y-3">
          {actionError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
              {actionError}
            </div>
          )}

          {items.map((item) => {
            const isEntrada = item.tipo === 'entrada'
            const isPostponing = postponingId === item.id
            const isBusy = busyId === item.id
            const cat = catMap.get(item.categoria_id)
            const showAdjustCheckbox =
              item.eh_fixo && (item.frequencia === 'mensal' || item.frequencia === 'semanal')

            return (
              <div
                key={item.id}
                className="rounded-[24px] border border-[#e0e8df] bg-white p-4 shadow-[0_4px_14px_rgba(18,53,36,0.04)] space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <span
                      className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white shadow-xs"
                      style={{ backgroundColor: cat?.cor || '#123524' }}
                    >
                      <CategoryIcon name={cat?.icone} className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                            isEntrada
                              ? 'bg-[#d4f97a] text-[#123524]'
                              : 'bg-[#e9efe8] text-[#123524]'
                          }`}
                        >
                          {isEntrada ? 'Entrada' : 'Gasto'}
                        </span>
                        {item.frequencia && (
                          <span className="rounded-full bg-[#f3f7f2] px-2.5 py-0.5 text-[10px] font-semibold text-[#5b7563]">
                            {FREQUENCIA_LABELS[item.frequencia]}
                          </span>
                        )}
                      </div>
                      <h3 className="mt-1.5 text-sm font-bold text-[#123524]">{item.descricao}</h3>
                      <p className="text-xs text-[#6e8d77]">
                        {cat?.nome ?? 'Categoria'} ·{' '}
                        {contaMap.get(item.conta_id) ?? 'Conta'} ·{' '}
                        <strong className="text-[#123524]">{formatDateBR(item.data_lancamento)}</strong>
                      </p>
                    </div>
                  </div>
                  <span
                    className={`shrink-0 text-base font-bold tabular-nums ${
                      isEntrada ? 'text-[#1c7c4a]' : 'text-[#123524]'
                    }`}
                  >
                    {formatCurrency(item.valor)}
                  </span>
                </div>

                {!isPostponing ? (
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void applyConfirm(item)}
                      className="flex items-center justify-center gap-1.5 rounded-full bg-[#123524] px-3 py-2.5 text-xs font-bold text-[#d4f97a] transition hover:bg-[#194731] disabled:opacity-60 cursor-pointer"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      {isEntrada ? 'Já recebi' : 'Já paguei'}
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => startPostpone(item)}
                      className="flex items-center justify-center gap-1.5 rounded-full border border-[#d9e4d7] bg-[#f3f7f2] px-3 py-2.5 text-xs font-bold text-[#123524] transition hover:bg-[#e5eee3] disabled:opacity-60 cursor-pointer"
                    >
                      <CalendarClock className="h-4 w-4" />
                      {isEntrada ? 'Ainda não recebi' : 'Ainda não paguei'}
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3 rounded-2xl bg-[#f3f7f2] p-3.5">
                    <p className="text-xs font-bold text-[#123524]">Adiar para quando?</p>

                    {showAdjustCheckbox && (
                      <label className="flex items-start gap-2.5 rounded-xl border border-[#c5e878] bg-[#eef9d5] px-3 py-2 text-xs font-medium text-[#123524] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={adjustFuture}
                          onChange={(e) => setAdjustFuture(e.target.checked)}
                          className="mt-0.5 h-4 w-4 rounded accent-[#123524]"
                        />
                        <span>Ajustar esse dia para os movimentos futuros</span>
                      </label>
                    )}

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void applyPostpone(item, addDaysIso(today, 1))}
                        className="rounded-full border border-[#e0e8df] bg-white px-3 py-2 text-xs font-semibold text-[#123524] hover:bg-[#e9f7c9] disabled:opacity-60 cursor-pointer"
                      >
                        Amanhã
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void applyPostpone(item, addDaysIso(today, 3))}
                        className="rounded-full border border-[#e0e8df] bg-white px-3 py-2 text-xs font-semibold text-[#123524] hover:bg-[#e9f7c9] disabled:opacity-60 cursor-pointer"
                      >
                        Em 3 dias
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void applyPostpone(item, addDaysIso(today, 7))}
                        className="rounded-full border border-[#e0e8df] bg-white px-3 py-2 text-xs font-semibold text-[#123524] hover:bg-[#e9f7c9] disabled:opacity-60 cursor-pointer"
                      >
                        Em 7 dias
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => setShowDatePicker((v) => !v)}
                        className={`rounded-full border px-3 py-2 text-xs font-semibold cursor-pointer ${
                          showDatePicker
                            ? 'border-[#123524] bg-[#123524] text-[#d4f97a]'
                            : 'border-[#e0e8df] bg-white text-[#123524] hover:bg-[#e9f7c9]'
                        }`}
                      >
                        Escolher data
                      </button>
                    </div>

                    {showDatePicker && (
                      <div className="flex items-center gap-2 pt-1">
                        <CustomDatePicker
                          value={customDate}
                          onChange={setCustomDate}
                          variant="compact"
                          className="flex-1"
                        />
                        <button
                          type="button"
                          disabled={isBusy || !customDate}
                          onClick={() => void applyPostpone(item, customDate)}
                          className="rounded-full bg-[#123524] px-4 py-2 text-xs font-bold text-[#d4f97a] hover:bg-[#194731] disabled:opacity-60 cursor-pointer"
                        >
                          Adiar
                        </button>
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => setPostponingId(null)}
                      className="text-xs font-semibold text-[#6e8d77] hover:text-[#123524] cursor-pointer"
                    >
                      Cancelar
                    </button>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>
    </div>,
    document.body,
  )
}