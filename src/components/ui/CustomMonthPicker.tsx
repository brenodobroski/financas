import { useEffect, useRef, useState } from 'react'
import { ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react'
import { formatMonthTitle } from '../../utils/format'

interface CustomMonthPickerProps {
  value: string // YYYY-MM or '' when allowAll
  onChange: (monthKey: string) => void
  allowAll?: boolean
  allLabel?: string
  className?: string
  variant?: 'pill' | 'compact'
}

const MONTHS_SHORT = [
  'Jan',
  'Fev',
  'Mar',
  'Abr',
  'Mai',
  'Jun',
  'Jul',
  'Ago',
  'Set',
  'Out',
  'Nov',
  'Dez',
]

export function CustomMonthPicker({
  value,
  onChange,
  allowAll = false,
  allLabel = 'Todos os meses',
  className = '',
  variant = 'pill',
}: CustomMonthPickerProps) {
  const currentYear = new Date().getFullYear()
  const [open, setOpen] = useState(false)
  const [viewYear, setViewYear] = useState(
    value ? Number(value.split('-')[0]) : currentYear,
  )
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (open && value) {
      setViewYear(Number(value.split('-')[0]))
    }
  }, [open, value])

  useEffect(() => {
    if (!open) return
    function handleOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', handleOutside)
    document.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('mousedown', handleOutside)
      document.removeEventListener('keydown', handleKey)
    }
  }, [open])

  const label = value ? formatMonthTitle(value) : allLabel

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className={`flex w-full items-center justify-between gap-2 rounded-full border border-[#e0e8df] bg-white font-semibold text-[#123524] shadow-[0_2px_10px_rgba(18,53,36,0.04)] transition hover:border-[#bfd0bc] cursor-pointer ${
          variant === 'compact' ? 'px-3.5 py-2 text-xs' : 'px-4 py-3 text-sm'
        }`}
      >
        <span className="truncate">{label}</span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-[#5c7a66] transition-transform duration-150 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <div className="animate-popover-in absolute left-0 z-50 mt-2 w-[264px] rounded-3xl border border-[#dce6db] bg-white p-4 shadow-[0_16px_40px_rgba(18,53,36,0.16)]">
          <div className="mb-3 flex items-center justify-between">
            <button
              type="button"
              onClick={() => setViewYear((y) => y - 1)}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-[#f3f7f2] text-[#123524] transition hover:bg-[#e3ece1] cursor-pointer"
              aria-label="Ano anterior"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="text-sm font-bold text-[#123524]">{viewYear}</span>
            <button
              type="button"
              onClick={() => setViewYear((y) => y + 1)}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-[#f3f7f2] text-[#123524] transition hover:bg-[#e3ece1] cursor-pointer"
              aria-label="Próximo ano"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {MONTHS_SHORT.map((m, idx) => {
              const mk = `${viewYear}-${String(idx + 1).padStart(2, '0')}`
              const isSelected = mk === value
              return (
                <button
                  key={mk}
                  type="button"
                  onClick={() => {
                    onChange(mk)
                    setOpen(false)
                  }}
                  className={`rounded-2xl py-2.5 text-xs font-semibold transition cursor-pointer ${
                    isSelected
                      ? 'bg-[#123524] text-[#d4f97a] shadow-sm'
                      : 'bg-[#f3f7f2] text-[#123524] hover:bg-[#e5eee3]'
                  }`}
                >
                  {m}
                </button>
              )
            })}
          </div>

          {allowAll && (
            <button
              type="button"
              onClick={() => {
                onChange('')
                setOpen(false)
              }}
              className={`mt-3 w-full rounded-full py-2 text-xs font-semibold transition cursor-pointer ${
                value === ''
                  ? 'bg-[#d4f97a] text-[#123524]'
                  : 'bg-[#f3f7f2] text-[#4f6d59] hover:bg-[#e5eee3]'
              }`}
            >
              {allLabel}
            </button>
          )}
        </div>
      )}
    </div>
  )
}
