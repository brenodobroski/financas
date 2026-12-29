import { useEffect, useRef, useState } from 'react'
import { Check, ChevronDown } from 'lucide-react'
import { CategoryIcon } from '../../utils/categoryIcons'

export interface SelectOption {
  value: string
  label: string
  sublabel?: string
  color?: string | null
  icon?: string | null
  badge?: string
}

interface CustomSelectProps {
  value: string
  onChange: (value: string) => void
  options: SelectOption[]
  placeholder?: string
  className?: string
  buttonClassName?: string
  variant?: 'pill' | 'field' | 'compact'
  disabled?: boolean
  ariaLabel?: string
}

export function CustomSelect({
  value,
  onChange,
  options,
  placeholder = 'Selecionar...',
  className = '',
  buttonClassName = '',
  variant = 'field',
  disabled = false,
  ariaLabel,
}: CustomSelectProps) {
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  const selected = options.find((o) => o.value === value)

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

  const baseButton =
    variant === 'pill'
      ? 'flex w-full items-center justify-between gap-2 rounded-full border border-[#e0e8df] bg-white px-4 py-3 text-sm font-medium text-[#123524] shadow-[0_2px_10px_rgba(18,53,36,0.04)] transition hover:border-[#bfd0bc] focus:border-[#123524]'
      : variant === 'compact'
        ? 'flex w-full items-center justify-between gap-2 rounded-full border border-[#e0e8df] bg-white px-3.5 py-2 text-xs font-semibold text-[#123524] shadow-[0_1px_4px_rgba(18,53,36,0.04)] transition hover:border-[#bfd0bc]'
        : 'flex w-full items-center justify-between gap-2 rounded-2xl border border-[#e0e8df] bg-white px-4 py-3 text-sm font-medium text-[#123524] transition hover:border-[#bfd0bc] focus:border-[#123524]'

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className={`${baseButton} ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'} ${buttonClassName}`}
      >
        <span className="flex items-center gap-2.5 min-w-0 truncate">
          {selected?.icon ? (
            <span
              className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-white"
              style={{ backgroundColor: selected.color || '#123524' }}
            >
              <CategoryIcon name={selected.icon} className="h-3 w-3" />
            </span>
          ) : selected?.color ? (
            <span
              className="h-2.5 w-2.5 shrink-0 rounded-full ring-2 ring-black/5"
              style={{ backgroundColor: selected.color }}
            />
          ) : null}
          <span className={`truncate ${selected ? 'text-[#123524]' : 'text-[#7c9484]'}`}>
            {selected ? selected.label : placeholder}
          </span>
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-[#5c7a66] transition-transform duration-150 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          className="animate-popover-in absolute left-0 right-0 z-50 mt-2 max-h-60 min-w-[180px] overflow-y-auto rounded-2xl border border-[#dce6db] bg-white p-1.5 shadow-[0_12px_32px_rgba(18,53,36,0.14)]"
        >
          {options.length === 0 ? (
            <div className="px-3 py-2.5 text-center text-xs text-[#6e8d77]">
              Nenhuma opção disponível
            </div>
          ) : (
            options.map((opt) => {
              const isSelected = opt.value === value
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => {
                    onChange(opt.value)
                    setOpen(false)
                  }}
                  className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left text-sm transition cursor-pointer ${
                    isSelected
                      ? 'bg-[#e9f7c9] font-semibold text-[#123524]'
                      : 'text-[#1f3b2c] hover:bg-[#f3f7f2]'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    {opt.icon ? (
                      <span
                        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-white"
                        style={{ backgroundColor: opt.color || '#123524' }}
                      >
                        <CategoryIcon name={opt.icon} className="h-3.5 w-3.5" />
                      </span>
                    ) : opt.color ? (
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: opt.color }}
                      />
                    ) : null}
                    <span className="truncate">
                      <span className="block truncate">{opt.label}</span>
                      {opt.sublabel && (
                        <span className="block truncate text-[11px] font-normal text-[#6e8d77]">
                          {opt.sublabel}
                        </span>
                      )}
                    </span>
                  </span>
                  <span className="flex items-center gap-1.5 shrink-0">
                    {opt.badge && (
                      <span className="rounded-full bg-[#e9efe8] px-2 py-0.5 text-[10px] font-semibold text-[#3f5f4b]">
                        {opt.badge}
                      </span>
                    )}
                    {isSelected && <Check className="h-4 w-4 text-[#123524]" />}
                  </span>
                </button>
              )
            })
          )}
        </div>
      )}
    </div>
  )
}