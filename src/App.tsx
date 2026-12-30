import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { AnalyticsView } from './components/AnalyticsView'
import { AuthScreen } from './components/AuthScreen'
import { ConfiguracoesView } from './components/ConfiguracoesView'
import { DashboardView } from './components/DashboardView'
import { LancamentoModal } from './components/LancamentoModal'
import { LancamentosView } from './components/LancamentosView'
import { Layout, TabKey } from './components/Layout'
import { PendingModal } from './components/PendingModal'
import {
  confirmLancamento,
  createLancamento,
  deleteLancamento,
  loadAllData,
  postponeLancamento,
  removePushSubscription,
  resetLocalDemoData,
  saveCategoria,
  saveConta,
  savePushSubscription,
  saveTag,
  toggleCategoriaAtiva,
  toggleContaAtiva,
  toggleTagAtiva,
  updateLancamento,
} from './data/repository'
import { isSupabaseConfigured, supabase } from './data/supabase'
import { Categoria, Conta, Lancamento, LancamentoInput, Tag, TipoLancamento } from './types/finance'
import { configureNativeStatusBar, setupNativeListeners, type WidgetAction } from './utils/native'
import { todayIso } from './utils/dates'

const DEMO_USER_ID = 'local-demo-user'

export function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [authReady, setAuthReady] = useState(!isSupabaseConfigured)

  const [activeTab, setActiveTab] = useState<TabKey>('inicio')
  const [contas, setContas] = useState<Conta[]>([])
  const [categorias, setCategorias] = useState<Categoria[]>([])
  const [tags, setTags] = useState<Tag[]>([])
  const [lancamentos, setLancamentos] = useState<Lancamento[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Modals
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Lancamento | null>(null)
  const [initialTipo, setInitialTipo] = useState<TipoLancamento>('gasto')
  const [pendingModalOpen, setPendingModalOpen] = useState(false)
  const [globalSearch, setGlobalSearch] = useState('')
  const autoOpenedPendingRef = useRef(false)

  const userId = isSupabaseConfigured ? session?.user?.id ?? null : DEMO_USER_ID

  // Supabase Auth listener
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setAuthReady(true)
    })
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession)
    })
    return () => {
      listener.subscription.unsubscribe()
    }
  }, [])

  const refreshData = useCallback(async () => {
    if (!userId) return
    setLoading(true)
    setError(null)
    try {
      const data = await loadAllData(userId)
      setContas(data.contas)
      setCategorias(data.categorias)
      setTags(data.tags)
      setLancamentos(data.lancamentos)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar dados.')
    } finally {
      setLoading(false)
    }
  }, [userId])

  useEffect(() => {
    if (!authReady) return
    if (!userId) {
      setLoading(false)
      return
    }
    void refreshData()
  }, [authReady, userId, refreshData])

  // Due pending fixed/installment items (data_lancamento <= today)
  const pendingDueItems = useMemo(() => {
    const today = todayIso()
    return lancamentos
      .filter((l) => l.status === 'pendente' && l.data_lancamento <= today)
      .sort((a, b) => a.data_lancamento.localeCompare(b.data_lancamento))
  }, [lancamentos])

  // Automatically open pending confirmation modal once when the app opens
  useEffect(() => {
    if (loading || autoOpenedPendingRef.current) return
    if (pendingDueItems.length > 0) {
      autoOpenedPendingRef.current = true
      setPendingModalOpen(true)
    }
  }, [loading, pendingDueItems.length])

  // Keep latest modal/tab state available to native Android listeners
  const navStateRef = useRef({
    modalOpen,
    pendingModalOpen: pendingModalOpen && pendingDueItems.length > 0,
    activeTab,
  })
  navStateRef.current = {
    modalOpen,
    pendingModalOpen: pendingModalOpen && pendingDueItems.length > 0,
    activeTab,
  }

  // Native Android status bar, back button and widget deep links
  useEffect(() => {
    void configureNativeStatusBar()

    return setupNativeListeners({
      onBackButton: () => {
        const state = navStateRef.current
        if (state.modalOpen) {
          setModalOpen(false)
          setEditing(null)
          return true
        }
        if (state.pendingModalOpen) {
          setPendingModalOpen(false)
          return true
        }
        if (state.activeTab !== 'inicio') {
          setActiveTab('inicio')
          return true
        }
        return false
      },
      onWidgetAction: (action: WidgetAction) => {
        if (action.type === 'novo') {
          setPendingModalOpen(false)
          setEditing(null)
          setInitialTipo(action.tipo)
          setModalOpen(true)
        } else if (action.type === 'pendencias') {
          setModalOpen(false)
          setEditing(null)
          setPendingModalOpen(true)
        }
      },
    })
  }, [])

  // Lock background page scroll while any modal is open
  const isAnyModalOpen =
    authReady &&
    (!isSupabaseConfigured || Boolean(session)) &&
    (modalOpen || (pendingModalOpen && pendingDueItems.length > 0))

  useEffect(() => {
    if (!isAnyModalOpen) return

    const html = document.documentElement
    const body = document.body
    const prevHtmlOverflow = html.style.overflow
    const prevHtmlOverscroll = html.style.overscrollBehavior
    const prevBodyOverflow = body.style.overflow
    const prevBodyOverscroll = body.style.overscrollBehavior

    html.style.overflow = 'hidden'
    html.style.overscrollBehavior = 'none'
    body.style.overflow = 'hidden'
    body.style.overscrollBehavior = 'none'

    return () => {
      html.style.overflow = prevHtmlOverflow
      html.style.overscrollBehavior = prevHtmlOverscroll
      body.style.overflow = prevBodyOverflow
      body.style.overscrollBehavior = prevBodyOverscroll
    }
  }, [isAnyModalOpen])

  // Handlers
  async function handleSaveLancamento(input: LancamentoInput, editingItem?: Lancamento) {
    if (!userId) return
    if (editingItem) {
      await updateLancamento(editingItem, input)
    } else {
      await createLancamento(userId, input)
    }
    await refreshData()
  }

  async function handleDeleteLancamento(item: Lancamento) {
    await deleteLancamento(item.id)
    await refreshData()
  }

  async function handleConfirmLancamento(item: Lancamento) {
    await confirmLancamento(item)
    await refreshData()
  }

  async function handlePostponeLancamento(item: Lancamento, newDate: string, adjustFuture: boolean) {
    await postponeLancamento(item, newDate, adjustFuture)
    await refreshData()
  }

  async function handleSaveConta(input: { id?: string; nome: string; saldo_inicial: number; cor?: string | null }) {
    if (!userId) return
    await saveConta(userId, input)
    await refreshData()
  }

  async function handleSaveCategoria(input: {
    id?: string
    nome: string
    tipo: TipoLancamento
    cor?: string | null
    icone?: string | null
  }) {
    if (!userId) return
    await saveCategoria(userId, input)
    await refreshData()
  }

  async function handleSaveTag(input: { id?: string; nome: string; cor?: string | null }) {
    if (!userId) return
    await saveTag(userId, input)
    await refreshData()
  }

  if (!authReady) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-500">
        Carregando...
      </div>
    )
  }

  if (isSupabaseConfigured && !session) {
    return <AuthScreen />
  }

  return (
    <>
      <Layout
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onNewLancamento={(tipo = 'gasto') => {
          setEditing(null)
          setInitialTipo(tipo)
          setModalOpen(true)
        }}
        pendingDueCount={pendingDueItems.length}
        onOpenPendingModal={() => setPendingModalOpen(true)}
        isDemoMode={!isSupabaseConfigured}
        globalSearch={globalSearch}
        onGlobalSearchChange={setGlobalSearch}
        onSignOut={
          isSupabaseConfigured && supabase
            ? () => {
                void supabase!.auth.signOut()
              }
            : undefined
        }
      >
        {error && (
          <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {loading && lancamentos.length === 0 && contas.length === 0 ? (
          <div className="py-16 text-center text-sm text-slate-500">Carregando seus dados...</div>
        ) : activeTab === 'inicio' ? (
          <DashboardView
            contas={contas}
            categorias={categorias}
            lancamentos={lancamentos}
            pendingDueCount={pendingDueItems.length}
            onOpenPendingModal={() => setPendingModalOpen(true)}
            onOpenAtividade={() => setActiveTab('lancamentos')}
            onEditLancamento={(item) => {
              setEditing(item)
              setModalOpen(true)
            }}
            onConfirmLancamento={handleConfirmLancamento}
            onNewLancamento={(tipo = 'gasto') => {
              setEditing(null)
              setInitialTipo(tipo)
              setModalOpen(true)
            }}
          />
        ) : activeTab === 'analytics' ? (
          <AnalyticsView
            lancamentos={lancamentos}
            categorias={categorias}
            onBack={() => setActiveTab('inicio')}
          />
        ) : activeTab === 'lancamentos' ? (
          <LancamentosView
            lancamentos={lancamentos}
            contas={contas}
            categorias={categorias}
            tags={tags}
            search={globalSearch}
            onSearchChange={setGlobalSearch}
            onNew={() => {
              setEditing(null)
              setInitialTipo('gasto')
              setModalOpen(true)
            }}
            onEdit={(item) => {
              setEditing(item)
              setModalOpen(true)
            }}
            onConfirm={handleConfirmLancamento}
          />
        ) : (
          <ConfiguracoesView
            contas={contas}
            categorias={categorias}
            tags={tags}
            lancamentos={lancamentos}
            isDemoMode={!isSupabaseConfigured}
            userEmail={session?.user?.email ?? null}
            onSaveConta={handleSaveConta}
            onToggleContaAtiva={async (id, ativa) => {
              await toggleContaAtiva(id, ativa)
              await refreshData()
            }}
            onSaveCategoria={handleSaveCategoria}
            onToggleCategoriaAtiva={async (id, ativa) => {
              await toggleCategoriaAtiva(id, ativa)
              await refreshData()
            }}
            onSaveTag={handleSaveTag}
            onToggleTagAtiva={async (id, ativa) => {
              await toggleTagAtiva(id, ativa)
              await refreshData()
            }}
            onSavePushSubscription={async (keys) => {
              if (!userId) return
              await savePushSubscription(userId, keys)
            }}
            onRemovePushSubscription={async (endpoint) => {
              await removePushSubscription(endpoint)
            }}
            onSignOut={
              isSupabaseConfigured && supabase
                ? async () => {
                    await supabase!.auth.signOut()
                  }
                : undefined
            }
            onResetDemo={
              !isSupabaseConfigured
                ? () => {
                    const seed = resetLocalDemoData()
                    setContas(seed.contas)
                    setCategorias(seed.categorias)
                    setTags(seed.tags)
                    setLancamentos(seed.lancamentos)
                    autoOpenedPendingRef.current = false
                  }
                : undefined
            }
          />
        )}
      </Layout>

      <LancamentoModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false)
          setEditing(null)
        }}
        onSave={handleSaveLancamento}
        onDelete={handleDeleteLancamento}
        onConfirm={handleConfirmLancamento}
        editing={editing}
        initialTipo={initialTipo}
        contas={contas}
        categorias={categorias}
        tags={tags}
      />

      <PendingModal
        open={pendingModalOpen}
        onClose={() => setPendingModalOpen(false)}
        items={pendingDueItems}
        contas={contas}
        categorias={categorias}
        onConfirm={handleConfirmLancamento}
        onPostpone={handlePostponeLancamento}
      />
    </>
  )
}

export default App