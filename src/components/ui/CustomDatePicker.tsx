import { useEffect, useMemo, useRef, useState } from 'react'
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react'
import { formatDateBR, parseIsoDate, todayIso } from '../../utils/dates'
import { formatIsoDate } from '../../utils/holidays'

interface CustomDatePickerProps {
  value: string // YYYY-MM-DD
  onChange: (iso: string) => void
  className?: string
  placeholder?: string
  align?: 'left' | 'right'
  variant?: 'field' | 'compact'
}

const WEEKDAYS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']
const MONTHS_PT = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
]

export function CustomDatePicker({
  value,
  onChange,
  className = '',
  placeholder = 'Selecionar data',
  align = 'left',
  variant = 'field',
}: CustomDatePickerProps) {
  const today = useMemo(() => todayIso(), [])
  const initial = value ? parseIsoDate(value) : parseIsoDate(today)

  const [open, setOpen] = useState(false)
  const [viewYear, setViewYear] = useState(initial.year)
  const [viewMonth, setViewMonth] = useState(initial.month) // 1..12
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (open && value) {
      const p = parseIsoDate(value)
      setViewYear(p.year)
      setViewMonth(p.month)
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

  function shiftMonth(delta: number) {
    const total = viewYear * 12 + (viewMonth - 1) + delta
    setViewYear(Math.floor(total / 12))
    setViewMonth((total % 12) + 1)
  }

  const calendarCells = useMemo(() => {
    const firstDow = new Date(viewYear, viewMonth - 1, 1).getDay()
    const daysCount = new Date(viewYear, viewMonth, 0).getDate()
    const cells: { iso: string; day: number; inMonth: boolean }[] = []

    // Previous month trailing days
    const prevMonthTotal = viewYear * 12 + (viewMonth - 1) - 1
    const prevYear = Math.floor(prevMonthTotal / 12)
    const prevMonth = (prevMonthTotal % 12) + 1
    const prevDaysCount = new Date(prevYear, prevMonth, 0).getDate()
    for (let i = firstDow - 1; i >= 0; i--) {
      const d = prevDaysCount - i
      cells.push({ iso: formatIsoDate(prevYear, prevMonth, d), day: d, inMonth: false })
    }

    // Current month days
    for (let d = 1; d <= daysCount; d++) {
      cells.push({ iso: formatIsoDate(viewYear, viewMonth, d), day: d, inMonth: true })
    }

    // Next month leading days to fill 6x7 grid cleanly (or last complete week)
    const nextMonthTotal = viewYear * 12 + (viewMonth - 1) + 1
    const nextYear = Math.floor(nextMonthTotal / 12)
    const nextMonth = (nextMonthTotal % 12) + 1
    let nd = 1
    while (cells.length % 7 !== 0) {
      cells.push({ iso: formatIsoDate(nextYear, nextMonth, nd), day: nd, inMonth: false })
      nd++
    }

    return cells
  }, [viewYear, viewMonth])

  const formattedLabel = useMemo(() => {
    if (!value) return placeholder
    const { year, month, day } = parseIsoDate(value)
    const shortMonth = MONTHS_PT[month - 1].slice(0, 3).toLowerCase()
    return `${String(day).padStart(2, '0')} ${shortMonth} ${year} (${formatDateBR(value)})`
  }, [value, placeholder])

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className={`flex w-full items-center justify-between gap-2 border border-[#e0e8df] bg-white text-left transition hover:border-[#bfd0bc] cursor-pointer ${
          variant === 'compact'
            ? 'rounded-xl px-3 py-2 text-xs font-medium text-[#123524]'
            : 'rounded-2xl px-4 py-3 text-sm font-medium text-[#123524]'
        }`}
      >
        <span className={value ? 'text-[#123524]' : 'text-[#7c9484]'}>
          {variant === 'compact' && value ? formatDateBR(value) : formattedLabel}
        </span>
        <Calendar className="h-4 w-4 shrink-0 text-[#5c7a66]" />
      </button>

      {open && (
        <div
          className={`animate-popover-in absolute z-50 mt-2 w-[288px] rounded-3xl border border-[#dce6db] bg-white p-4 shadow-[0_16px_40px_rgba(18,53,36,0.16)] ${
            align === 'right' ? 'right-0' : 'left-0'
          }`}
        >
          {/* Header */}
          <div className="mb-3 flex items-center justify-between">
            <button
              type="button"
              onClick={() => shiftMonth(-1)}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-[#f3f7f2] text-[#123524] transition hover:bg-[#e3ece1] cursor-pointer"
              aria-label="Mês anterior"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="text-sm font-bold text-[#123524]">
              {MONTHS_PT[viewMonth - 1]} {viewYear}
            </span>
            <button
              type="button"
              onClick={() => shiftMonth(1)}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-[#f3f7f2] text-[#123524] transition hover:bg-[#e3ece1] cursor-pointer"
              aria-label="Próximo mês"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {/* Weekdays */}
          <div className="mb-1 grid grid-cols-7 text-center">
            {WEEKDAYS.map((w) => (
              <span key={w} className="py-1 text-[10px] font-semibold uppercase text-[#7c9484]">
                {w}
              </span>
            ))}
          </div>

          {/* Day grid */}
          <div className="grid grid-cols-7 gap-1">
            {calendarCells.map((cell) => {
              const isSelected = cell.iso === value
              const isToday = cell.iso === today
              return (
                <button
                  key={cell.iso}
                  type="button"
                  onClick={() => {
                    onChange(cell.iso)
                    setOpen(false)
                  }}
                  className={`flex h-9 w-9 items-center justify-center rounded-full text-xs font-semibold transition cursor-pointer ${
                    isSelected
                      ? 'bg-[#123524] text-[#d4f97a] shadow-sm'
                      : isToday
                        ? 'bg-[#e9f7c9] text-[#123524] ring-1 ring-[#a7d84e]'
                        : cell.inMonth
                          ? 'text-[#123524] hover:bg-[#f3f7f2]'
                          : 'text-[#b5c4b9] hover:bg-[#f3f7f2]'
                  }`}
                >
                  {cell.day}
                </button>
              )
            })}
          </div>

          {/* Quick footer */}
          <div className="mt-3 flex items-center justify-between border-t border-[#ebf1ea] pt-2.5">
            <button
              type="button"
              onClick={() => {
                onChange(today)
                setOpen(false)
              }}
              className="rounded-full bg-[#e9f7c9] px-3 py-1 text-[11px] font-bold text-[#123524] hover:bg-[#d4f97a] cursor-pointer"
            >
              Hoje
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="text-[11px] font-semibold text-[#6e8d77] hover:text-[#123524] cursor-pointer"
            >
              Fechar
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
