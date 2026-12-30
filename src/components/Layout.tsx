import { FormEvent, ReactNode, useEffect, useRef, useState } from 'react'
import {
  BarChart3,
  Bell,
  Home,
  List,
  LogOut,
  Plus,
  Search,
  Settings,
  Wallet,
  Calculator
} from 'lucide-react'
import { setStatusBarAppearance } from '../utils/native'

export type TabKey = 'inicio' | 'analytics' | 'simulador' | 'lancamentos' | 'configuracoes'

interface LayoutProps {
  activeTab: TabKey
  onTabChange: (tab: TabKey) => void
  onNewLancamento: (initialTipo?: 'gasto' | 'entrada') => void
  pendingDueCount: number
  onOpenPendingModal: () => void
  isDemoMode: boolean
  globalSearch: string
  onGlobalSearchChange: (q: string) => void
  onSignOut?: () => void
  children: ReactNode
}

const MAIN_NAV: { key: TabKey; label: string; icon: typeof Home }[] = [
  { key: 'inicio', label: 'Início', icon: Home },
  { key: 'lancamentos', label: 'Lançamentos', icon: List },
  { key: 'analytics', label: 'Analytics', icon: BarChart3 },
  { key: 'simulador', label: 'Simulador', icon: Calculator },
]

const PAGE_TITLES: Record<TabKey, string> = {
  inicio: 'Visão geral',
  lancamentos: 'Lançamentos',
  analytics: 'Analytics',
  simulador: 'Simulador',
  configuracoes: 'Ajustes',
}

const MOBILE_NAV_LEFT: { key: TabKey; label: string; icon: typeof Home }[] = [
  { key: 'inicio', label: 'Início', icon: Home },
  { key: 'lancamentos', label: 'Atividade', icon: List },
]

const MOBILE_NAV_RIGHT: { key: TabKey; label: string; icon: typeof Home }[] = [
  { key: 'analytics', label: 'Analytics', icon: BarChart3 },
  { key: 'simulador', label: 'Simulador', icon: Calculator },
  { key: 'configuracoes', label: 'Ajustes', icon: Settings },
]

export function Layout({
  activeTab,
  onTabChange,
  onNewLancamento,
  pendingDueCount,
  onOpenPendingModal,
  isDemoMode,
  globalSearch,
  onGlobalSearchChange,
  onSignOut,
  children,
}: LayoutProps) {
  const [localQuery, setLocalQuery] = useState(globalSearch)
  const searchInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    setLocalQuery(globalSearch)
  }, [globalSearch])

  useEffect(() => {
    void setStatusBarAppearance(activeTab === 'inicio' ? 'dark-bg' : 'light-bg')
  }, [activeTab])

  // ⌘K / Ctrl+K shortcut to focus desktop search
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        searchInputRef.current?.focus()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  function handleSearchSubmit(e: FormEvent) {
    e.preventDefault()
    onGlobalSearchChange(localQuery)
    onTabChange('lancamentos')
  }

  return (
    <div className="min-h-dvh bg-[#f6f8f6] text-[#111f17] md:flex">
      {/* Desktop Sidebar — clean white Ramtabs-inspired style */}
      <aside className="hidden md:flex md:w-60 md:flex-col md:fixed md:inset-y-0 bg-white border-r border-[#e6ece6] z-30">
        {/* Brand */}
        <div className="flex items-center gap-2.5 px-5 py-5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#9ef058] text-[#102418] shadow-xs">
            <Wallet className="h-4 w-4 stroke-[2.5]" />
          </div>
          <div>
            <h1 className="text-sm font-bold leading-none text-[#102418]">Finanças</h1>
            <p className="mt-0.5 text-[10px] font-medium text-[#6f8375]">2027 · Pessoal</p>
          </div>
        </div>

        {/* Main navigation */}
        <nav className="flex-1 space-y-1 px-3 pt-2">
          {MAIN_NAV.map(({ key, label, icon: Icon }) => {
            const active = activeTab === key
            return (
              <button
                key={key}
                type="button"
                onClick={() => onTabChange(key)}
                className={`flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-[13px] font-semibold transition duration-150 cursor-pointer ${
                  active
                    ? 'bg-[#b6f47e] text-[#102418] shadow-[0_1px_2px_rgba(16,36,24,0.06)]'
                    : 'text-[#55695c] hover:bg-[#f2f6f2] hover:text-[#102418]'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{label}</span>
              </button>
            )
          })}
        </nav>

        {/* Bottom sidebar links */}
        <div className="space-y-1 border-t border-[#eef2ee] p-3">
          <button
            type="button"
            onClick={() => onTabChange('configuracoes')}
            className={`flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-[13px] font-semibold transition cursor-pointer ${
              activeTab === 'configuracoes'
                ? 'bg-[#b6f47e] text-[#102418]'
                : 'text-[#55695c] hover:bg-[#f2f6f2] hover:text-[#102418]'
            }`}
          >
            <Settings className="h-4 w-4" />
            <span>Ajustes</span>
          </button>

          {onSignOut && !isDemoMode && (
            <button
              type="button"
              onClick={onSignOut}
              className="flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-[13px] font-semibold text-[#55695c] transition hover:bg-rose-50 hover:text-rose-700 cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
              <span>Sair</span>
            </button>
          )}
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 md:pl-60 flex flex-col min-h-dvh">
        {/* Mobile safe-area top strip (prevents overlap on Android edge-to-edge) */}
        <div
          aria-hidden="true"
          className={`md:hidden sticky top-0 z-40 h-[env(safe-area-inset-top)] w-full shrink-0 transition-colors duration-200 ${
            activeTab === 'inicio' ? 'bg-[#0e2d1e]' : 'bg-[#f6f8f6]'
          }`}
        />

        {/* Desktop Top Bar */}
        <header className="hidden md:flex sticky top-0 z-20 items-center justify-between gap-4 border-b border-[#e6ece6] bg-white/95 backdrop-blur px-7 py-3.5">
          <h2 className="text-sm font-bold text-[#102418] shrink-0">
            {PAGE_TITLES[activeTab]}
          </h2>

          <div className="flex items-center gap-3 flex-1 justify-end max-w-2xl">
            <form onSubmit={handleSearchSubmit} className="relative flex-1 max-w-md">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#7c8f82]" />
              <input
                ref={searchInputRef}
                type="text"
                value={localQuery}
                onChange={(e) => {
                  setLocalQuery(e.target.value)
                  if (activeTab === 'lancamentos') {
                    onGlobalSearchChange(e.target.value)
                  }
                }}
                placeholder="Buscar lançamentos, categorias..."
                className="w-full rounded-xl border border-[#e2e8e2] bg-[#f7f9f7] py-2 pl-9 pr-14 text-xs text-[#102418] placeholder:text-[#829487] outline-none transition focus:border-[#9ef058] focus:bg-white focus:ring-2 focus:ring-[#b6f47e]/35"
              />
              <kbd className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md border border-[#dde5dd] bg-white px-1.5 py-0.5 text-[10px] font-semibold text-[#6f8375]">
                ⌘K
              </kbd>
            </form>

            <button
              type="button"
              onClick={onOpenPendingModal}
              className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#e2e8e2] bg-white text-[#415648] transition hover:bg-[#f2f6f2] cursor-pointer"
              title="Lançamentos pendentes"
            >
              <Bell className="h-4 w-4" />
              {pendingDueCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#ef4444] px-1 text-[9px] font-bold text-white">
                  {pendingDueCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => onNewLancamento('gasto')}
              className="flex shrink-0 items-center gap-1.5 rounded-xl bg-[#b6f47e] px-3.5 py-2 text-xs font-bold text-[#102418] transition hover:bg-[#a6ec68] active:scale-[0.97] cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
              Lançar
            </button>

            {isDemoMode && (
              <span className="shrink-0 rounded-full border border-[#e2e8e2] bg-[#f7f9f7] px-2.5 py-1 text-[10px] font-semibold text-[#5f7366]">
                Demo local
              </span>
            )}
          </div>
        </header>

        <main
          key={activeTab}
          className="mx-auto w-full max-w-[1320px] flex-1 pb-[calc(7rem+env(safe-area-inset-bottom))] md:px-7 md:py-6 md:pb-10 animate-fade-in-up"
        >
          {children}
        </main>
      </div>

      {/* Floating Bottom Navigation Pill (mobile with center + button) */}
      <div className="fixed inset-x-0 bottom-0 z-30 px-3 pb-safe md:hidden pointer-events-none">
        <nav className="pointer-events-auto mx-auto flex max-w-md items-center justify-between gap-1 rounded-full border border-[#e0e8df] bg-white/95 p-1.5 shadow-[0_10px_30px_rgba(18,53,36,0.12)] backdrop-blur">
          {MOBILE_NAV_LEFT.map(({ key, label, icon: Icon }) => {
            const active = activeTab === key
            return (
              <button
                key={key}
                type="button"
                onClick={() => onTabChange(key)}
                className={`flex flex-1 flex-col items-center justify-center gap-0.5 rounded-full py-2 text-[10px] font-semibold transition duration-200 active:scale-95 cursor-pointer ${
                  active
                    ? 'bg-[#d4f97a] text-[#123524]'
                    : 'text-[#5b7563] hover:text-[#123524]'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{label}</span>
              </button>
            )
          })}

          <button
            type="button"
            onClick={() => onNewLancamento('gasto')}
            aria-label="Novo lançamento"
            className="mx-1 -mt-3 flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#d4f97a] text-[#123524] shadow-[0_6px_16px_rgba(18,53,36,0.18)] ring-4 ring-white transition duration-150 hover:bg-[#c5ee64] active:scale-95 cursor-pointer"
          >
            <Plus className="h-6 w-6 stroke-[2.5]" />
          </button>

          {MOBILE_NAV_RIGHT.map(({ key, label, icon: Icon }) => {
            const active = activeTab === key
            return (
              <button
                key={key}
                type="button"
                onClick={() => onTabChange(key)}
                className={`flex flex-1 flex-col items-center justify-center gap-0.5 rounded-full py-2 text-[10px] font-semibold transition duration-200 active:scale-95 cursor-pointer ${
                  active
                    ? 'bg-[#d4f97a] text-[#123524]'
                    : 'text-[#5b7563] hover:text-[#123524]'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{label}</span>
              </button>
            )
          })}
        </nav>
      </div>
    </div>
  )
}