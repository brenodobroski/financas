import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { AlertTriangle } from 'lucide-react'

interface ConfirmDialogProps {
  open: boolean
  title: string
  description: string
  confirmLabel?: string
  cancelLabel?: string
  variant?: 'danger' | 'default'
  busy?: boolean
  onConfirm: () => void | Promise<void>
  onCancel: () => void
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirmar',
  cancelLabel = 'Cancelar',
  variant = 'default',
  busy = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const backdropRef = useRef<HTMLDivElement>(null)
  const cardRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape' && !busy) {
        onCancel()
      }
    }
    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [open, busy, onCancel])

  useEffect(() => {
    if (!open) return
    const backdrop = backdropRef.current
    if (!backdrop) return

    function handleTouchMove(e: TouchEvent) {
      if (!cardRef.current?.contains(e.target as Node)) {
        e.preventDefault()
      }
    }

    backdrop.addEventListener('touchmove', handleTouchMove, { passive: false })
    return () => backdrop.removeEventListener('touchmove', handleTouchMove)
  }, [open])

  if (!open) return null

  return createPortal(
    <div
      ref={backdropRef}
      onClick={() => {
        if (!busy) onCancel()
      }}
      className="animate-backdrop-in fixed inset-0 z-[120] flex items-center justify-center bg-[#0a2016]/55 p-4 backdrop-blur-[2px]"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      aria-describedby="confirm-dialog-desc"
    >
      <div
        ref={cardRef}
        onClick={(e) => e.stopPropagation()}
        className="animate-scale-in w-full max-w-sm rounded-3xl border border-[#e0e8df] bg-white p-5 shadow-2xl space-y-4"
      >
        <div className="flex items-start gap-3">
          {variant === 'danger' && (
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-rose-50 text-rose-600">
              <AlertTriangle className="h-5 w-5" />
            </div>
          )}
          <div className="min-w-0">
            <h3 id="confirm-dialog-title" className="text-base font-bold text-[#102418]">
              {title}
            </h3>
            <p id="confirm-dialog-desc" className="mt-1 text-xs leading-relaxed text-[#5b7563]">
              {description}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="rounded-full border border-[#dce4dc] bg-white px-4 py-2 text-xs font-semibold text-[#55695c] transition hover:bg-[#f2f6f2] disabled:opacity-60 cursor-pointer"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => void onConfirm()}
            className={`rounded-full px-4 py-2 text-xs font-bold transition disabled:opacity-60 cursor-pointer ${
              variant === 'danger'
                ? 'bg-rose-600 text-white hover:bg-rose-700'
                : 'bg-[#123524] text-[#d4f97a] hover:bg-[#194731]'
            }`}
          >
            {busy ? 'Aguarde...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}