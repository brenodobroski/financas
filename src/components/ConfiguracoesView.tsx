import { FormEvent, useEffect, useMemo, useState } from 'react'
import {
  Archive,
  Bell,
  BellOff,
  Download,
  LogOut,
  Pencil,
  Plus,
  RotateCcw,
  Tag as TagIcon,
  Wallet,
  Shapes,
} from 'lucide-react'
import { Categoria, COLOR_PRESETS, Conta, Lancamento, Tag, TipoLancamento } from '../types/finance'
import {
  CategoryIcon,
  DEFAULT_CATEGORY_ICON,
  getCategoryIconsByTipo,
} from '../utils/categoryIcons'
import { exportBackupJson, exportLancamentosCsv } from '../utils/export'
import { isNativeAndroid } from '../utils/native'
import {
  getCurrentPushEndpoint,
  isPushSupported,
  subscribeWebPush,
  unsubscribeWebPush,
} from '../utils/push'
import { parseCurrencyInput, formatCurrency } from '../utils/format'
import { ConfirmDialog } from './ui/ConfirmDialog'
import { CustomSelect } from './ui/CustomSelect'

type SubTab = 'categorias' | 'tags' | 'contas'

interface ConfiguracoesViewProps {
  contas: Conta[]
  categorias: Categoria[]
  tags: Tag[]
  lancamentos: Lancamento[]
  isDemoMode: boolean
  userEmail?: string | null
  onSaveConta: (input: { id?: string; nome: string; saldo_inicial: number; cor?: string | null }) => Promise<void>
  onToggleContaAtiva: (id: string, ativa: boolean) => Promise<void>
  onSaveCategoria: (input: {
    id?: string
    nome: string
    tipo: TipoLancamento
    cor?: string | null
    icone?: string | null
  }) => Promise<void>
  onToggleCategoriaAtiva: (id: string, ativa: boolean) => Promise<void>
  onSaveTag: (input: { id?: string; nome: string; cor?: string | null }) => Promise<void>
  onToggleTagAtiva: (id: string, ativa: boolean) => Promise<void>
  onSavePushSubscription: (keys: { endpoint: string; p256dh: string; auth: string; dispositivo: string }) => Promise<void>
  onRemovePushSubscription: (endpoint: string) => Promise<void>
  onSignOut?: () => Promise<void>
  onResetDemo?: () => void
}

export function ConfiguracoesView({
  contas,
  categorias,
  tags,
  lancamentos,
  isDemoMode,
  userEmail,
  onSaveConta,
  onToggleContaAtiva,
  onSaveCategoria,
  onToggleCategoriaAtiva,
  onSaveTag,
  onToggleTagAtiva,
  onSavePushSubscription,
  onRemovePushSubscription,
  onSignOut,
  onResetDemo,
}: ConfiguracoesViewProps) {
  const nativeAndroid = isNativeAndroid()
  const [subTab, setSubTab] = useState<SubTab>('categorias')

  const [catEditingId, setCatEditingId] = useState<string | null>(null)
  const [catNome, setCatNome] = useState('')
  const [catTipo, setCatTipo] = useState<TipoLancamento>('gasto')
  const [catCor, setCatCor] = useState(COLOR_PRESETS[0])
  const [catIcone, setCatIcone] = useState(DEFAULT_CATEGORY_ICON)

  const [tagEditingId, setTagEditingId] = useState<string | null>(null)
  const [tagNome, setTagNome] = useState('')
  const [tagCor, setTagCor] = useState(COLOR_PRESETS[1])

  const [contaEditingId, setContaEditingId] = useState<string | null>(null)
  const [contaNome, setContaNome] = useState('')
  const [contaSaldo, setContaSaldo] = useState('0,00')
  const [contaCor, setContaCor] = useState(COLOR_PRESETS[0])

  const [pushEndpoint, setPushEndpoint] = useState<string | null>(null)
  const [pushMsg, setPushMsg] = useState<string | null>(null)
  const [pushErr, setPushErr] = useState<string | null>(null)
  const [pushBusy, setPushBusy] = useState(false)

  const [exportBusy, setExportBusy] = useState<'csv' | 'json' | null>(null)
  const [exportMsg, setExportMsg] = useState<string | null>(null)
  const [exportErr, setExportErr] = useState<string | null>(null)

  const [confirmResetOpen, setConfirmResetOpen] = useState(false)

  const availableIcons = useMemo(() => getCategoryIconsByTipo(catTipo), [catTipo])

  useEffect(() => {
    if (nativeAndroid) return
    void getCurrentPushEndpoint().then(setPushEndpoint).catch(() => {})
  }, [nativeAndroid])

  async function submitCategoria(e: FormEvent) {
    e.preventDefault()
    if (!catNome.trim()) return
    await onSaveCategoria({
      id: catEditingId ?? undefined,
      nome: catNome.trim(),
      tipo: catTipo,
      cor: catCor,
      icone: catIcone,
    })
    setCatEditingId(null)
    setCatNome('')
    setCatIcone(catTipo === 'entrada' ? 'briefcase' : DEFAULT_CATEGORY_ICON)
  }

  async function submitTag(e: FormEvent) {
    e.preventDefault()
    if (!tagNome.trim()) return
    await onSaveTag({
      id: tagEditingId ?? undefined,
      nome: tagNome.trim(),
      cor: tagCor,
    })
    setTagEditingId(null)
    setTagNome('')
  }

  async function submitConta(e: FormEvent) {
    e.preventDefault()
    if (!contaNome.trim()) return
    const saldoNum = parseCurrencyInput(contaSaldo)
    await onSaveConta({
      id: contaEditingId ?? undefined,
      nome: contaNome.trim(),
      saldo_inicial: Number.isFinite(saldoNum) ? saldoNum : 0,
      cor: contaCor,
    })
    setContaEditingId(null)
    setContaNome('')
    setContaSaldo('0,00')
  }

  async function handleEnablePush() {
    setPushBusy(true)
    setPushErr(null)
    setPushMsg(null)
    try {
      const keys = await subscribeWebPush()
      await onSavePushSubscription(keys)
      setPushEndpoint(keys.endpoint)
      setPushMsg('Notificações ativadas neste dispositivo!')
    } catch (err) {
      setPushErr(err instanceof Error ? err.message : 'Não foi possível ativar notificações.')
    } finally {
      setPushBusy(false)
    }
  }

  async function handleDisablePush() {
    setPushBusy(true)
    setPushErr(null)
    setPushMsg(null)
    try {
      const ep = await unsubscribeWebPush()
      if (ep) await onRemovePushSubscription(ep)
      setPushEndpoint(null)
      setPushMsg('Notificações desativadas neste dispositivo.')
    } catch (err) {
      setPushErr(err instanceof Error ? err.message : 'Erro ao desativar notificações.')
    } finally {
      setPushBusy(false)
    }
  }

  async function handleExportCsv() {
    setExportBusy('csv')
    setExportMsg(null)
    setExportErr(null)
    try {
      const res = await exportLancamentosCsv(lancamentos, contas, categorias, tags)
      if (res === 'shared') {
        setExportMsg('CSV pronto no menu de compartilhamento.')
      } else if (res === 'downloaded') {
        setExportMsg('CSV baixado com sucesso.')
      }
    } catch (err) {
      setExportErr(err instanceof Error ? err.message : 'Erro ao exportar CSV.')
    } finally {
      setExportBusy(null)
    }
  }

  async function handleExportJson() {
    setExportBusy('json')
    setExportMsg(null)
    setExportErr(null)
    try {
      const res = await exportBackupJson({ contas, categorias, tags, lancamentos })
      if (res === 'shared') {
        setExportMsg('Backup JSON pronto no menu de compartilhamento.')
      } else if (res === 'downloaded') {
        setExportMsg('Backup JSON baixado com sucesso.')
      }
    } catch (err) {
      setExportErr(err instanceof Error ? err.message : 'Erro ao exportar JSON.')
    } finally {
      setExportBusy(null)
    }
  }

  return (
    <div className="space-y-5 px-4 pt-5 md:px-0 md:pt-0">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-[#123524]">Ajustes</h2>
        <p className="text-xs text-[#6e8d77]">
          Gerencie categorias, tags, contas, notificações e backups
        </p>
      </div>

      {/* Segmented pill sub-tabs */}
      <div className="grid grid-cols-3 rounded-full bg-[#e6ede5] p-1">
        {(
          [
            { key: 'categorias', label: 'Categorias', icon: Shapes },
            { key: 'tags', label: 'Tags', icon: TagIcon },
            { key: 'contas', label: 'Contas', icon: Wallet },
          ] as const
        ).map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            type="button"
            onClick={() => setSubTab(key)}
            className={`flex items-center justify-center gap-1.5 rounded-full px-3 py-2.5 text-xs font-bold transition cursor-pointer ${
              subTab === key
                ? 'bg-white text-[#123524] shadow-[0_2px_8px_rgba(18,53,36,0.08)]'
                : 'text-[#5b7563] hover:text-[#123524]'
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* Categorias Section */}
      {subTab === 'categorias' && (
        <section className="rounded-[28px] border border-[#e0e8df] bg-white p-5 shadow-[0_6px_24px_rgba(18,53,36,0.04)] space-y-5">
          <form onSubmit={submitCategoria} className="space-y-4 rounded-2xl bg-[#f3f7f2] p-4">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-sm font-bold text-[#123524]">
                {catEditingId ? 'Editar categoria' : 'Nova categoria'}
              </h3>
              <div className="flex items-center gap-2 rounded-full bg-white px-2.5 py-1 border border-[#e0e8df]">
                <span
                  className="flex h-6 w-6 items-center justify-center rounded-full text-white"
                  style={{ backgroundColor: catCor }}
                >
                  <CategoryIcon name={catIcone} className="h-3.5 w-3.5" />
                </span>
                <span className="max-w-[120px] truncate text-xs font-semibold text-[#123524]">
                  {catNome.trim() || 'Prévia'}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <input
                type="text"
                required
                value={catNome}
                onChange={(e) => setCatNome(e.target.value)}
                placeholder={catTipo === 'entrada' ? 'Ex.: Salário, Dividendos' : 'Ex.: Padaria, Delivery'}
                className="rounded-2xl border border-[#e0e8df] bg-white px-4 py-2.5 text-sm text-[#123524] outline-none focus:border-[#123524] sm:col-span-2"
              />
              <CustomSelect
                value={catTipo}
                onChange={(v) => {
                  const nextTipo = v as TipoLancamento
                  setCatTipo(nextTipo)
                  const nextList = getCategoryIconsByTipo(nextTipo)
                  if (!nextList.some((opt) => opt.key === catIcone)) {
                    setCatIcone(nextTipo === 'entrada' ? 'briefcase' : DEFAULT_CATEGORY_ICON)
                  }
                }}
                variant="field"
                buttonClassName="py-2.5"
                options={[
                  { value: 'gasto', label: 'Gasto' },
                  { value: 'entrada', label: 'Entrada' },
                ]}
              />
            </div>

            {/* Paleta com 24 cores */}
            <div className="space-y-1.5">
              <span className="block text-[11px] font-semibold text-[#5b7563]">Cor</span>
              <div className="flex flex-wrap gap-2">
                {COLOR_PRESETS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setCatCor(c)}
                    className={`h-6 w-6 rounded-full cursor-pointer transition ${
                      catCor === c
                        ? 'ring-2 ring-[#123524] ring-offset-2 scale-105'
                        : 'opacity-85 hover:opacity-100'
                    }`}
                    style={{ backgroundColor: c }}
                    aria-label={`Cor ${c}`}
                  />
                ))}
              </div>
            </div>

            {/* Seletor de ícones dividido por tipo */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="block text-[11px] font-semibold text-[#5b7563]">
                  Ícones de {catTipo === 'entrada' ? 'entrada' : 'gasto'}
                </span>
                <span className="text-[10px] font-semibold text-[#6e8d77]">
                  {availableIcons.length} opções
                </span>
              </div>
              <div className="grid grid-cols-7 gap-2 sm:grid-cols-10 md:grid-cols-12 max-h-48 overflow-y-auto rounded-2xl border border-[#e0e8df] bg-white p-2.5">
                {availableIcons.map(({ key, label, icon: Icon }) => {
                  const active = catIcone === key
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setCatIcone(key)}
                      title={label}
                      aria-label={label}
                      style={active ? { backgroundColor: catCor } : undefined}
                      className={`flex h-9 w-9 mx-auto items-center justify-center rounded-xl transition cursor-pointer ${
                        active
                          ? 'text-white shadow-xs ring-2 ring-[#123524]/20 scale-105'
                          : 'bg-[#f3f7f2] text-[#3f5f4b] hover:bg-[#e5eee3] hover:text-[#123524]'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2">
              {catEditingId && (
                <button
                  type="button"
                  onClick={() => {
                    setCatEditingId(null)
                    setCatNome('')
                    setCatIcone(catTipo === 'entrada' ? 'briefcase' : DEFAULT_CATEGORY_ICON)
                  }}
                  className="rounded-full border border-[#d9e4d7] bg-white px-3.5 py-2 text-xs font-semibold text-[#5b7563] cursor-pointer"
                >
                  Cancelar
                </button>
              )}
              <button
                type="submit"
                className="flex items-center gap-1.5 rounded-full bg-[#123524] px-4 py-2 text-xs font-bold text-[#d4f97a] hover:bg-[#194731] cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                {catEditingId ? 'Salvar' : 'Adicionar'}
              </button>
            </div>
          </form>

          <div className="divide-y divide-[#eef3ed]">
            {categorias.map((cat) => (
              <div
                key={cat.id}
                className={`flex items-center justify-between gap-3 py-3 ${cat.ativa ? '' : 'opacity-55'}`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white shadow-xs"
                    style={{ backgroundColor: cat.cor || '#123524' }}
                  >
                    <CategoryIcon name={cat.icone} className="h-4 w-4" />
                  </span>
                  <span className="truncate text-sm font-semibold text-[#123524]">{cat.nome}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      cat.tipo === 'entrada'
                        ? 'bg-[#d4f97a] text-[#123524]'
                        : 'bg-[#e9efe8] text-[#3f5f4b]'
                    }`}
                  >
                    {cat.tipo === 'entrada' ? 'Entrada' : 'Gasto'}
                  </span>
                  {!cat.ativa && <span className="text-[10px] font-medium text-[#6e8d77]">Arquivada</span>}
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setCatEditingId(cat.id)
                      setCatNome(cat.nome)
                      setCatTipo(cat.tipo)
                      setCatCor(cat.cor || COLOR_PRESETS[0])
                      setCatIcone(cat.icone || DEFAULT_CATEGORY_ICON)
                    }}
                    className="rounded-full p-2 text-[#5b7563] hover:bg-[#f3f7f2] hover:text-[#123524] cursor-pointer"
                    title="Editar"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void onToggleCategoriaAtiva(cat.id, !cat.ativa)}
                    className="rounded-full p-2 text-[#5b7563] hover:bg-[#f3f7f2] hover:text-[#123524] cursor-pointer"
                    title={cat.ativa ? 'Arquivar' : 'Reativar'}
                  >
                    {cat.ativa ? <Archive className="h-4 w-4" /> : <RotateCcw className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Tags Section */}
      {subTab === 'tags' && (
        <section className="rounded-[28px] border border-[#e0e8df] bg-white p-5 shadow-[0_6px_24px_rgba(18,53,36,0.04)] space-y-5">
          <form onSubmit={submitTag} className="space-y-3 rounded-2xl bg-[#f3f7f2] p-4">
            <h3 className="text-sm font-bold text-[#123524]">
              {tagEditingId ? 'Editar tag' : 'Nova tag'}
            </h3>
            <input
              type="text"
              required
              value={tagNome}
              onChange={(e) => setTagNome(e.target.value)}
              placeholder="Ex.: Viagem, Emergência, Extra"
              className="w-full rounded-2xl border border-[#e0e8df] bg-white px-4 py-2.5 text-sm text-[#123524] outline-none focus:border-[#123524]"
            />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-2">
                {COLOR_PRESETS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setTagCor(c)}
                    className={`h-6 w-6 rounded-full cursor-pointer transition ${
                      tagCor === c ? 'ring-2 ring-[#123524] ring-offset-2' : 'opacity-85 hover:opacity-100'
                    }`}
                    style={{ backgroundColor: c }}
                    aria-label={`Cor ${c}`}
                  />
                ))}
              </div>
              <div className="flex items-center gap-2">
                {tagEditingId && (
                  <button
                    type="button"
                    onClick={() => {
                      setTagEditingId(null)
                      setTagNome('')
                    }}
                    className="rounded-full border border-[#d9e4d7] bg-white px-3.5 py-2 text-xs font-semibold text-[#5b7563] cursor-pointer"
                  >
                    Cancelar
                  </button>
                )}
                <button
                  type="submit"
                  className="flex items-center gap-1.5 rounded-full bg-[#123524] px-4 py-2 text-xs font-bold text-[#d4f97a] hover:bg-[#194731] cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  {tagEditingId ? 'Salvar' : 'Adicionar'}
                </button>
              </div>
            </div>
          </form>

          <div className="divide-y divide-[#eef3ed]">
            {tags.map((tag) => (
              <div
                key={tag.id}
                className={`flex items-center justify-between gap-3 py-3 ${tag.ativa ? '' : 'opacity-55'}`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="rounded-full px-3 py-1 text-xs font-bold text-white"
                    style={{ backgroundColor: tag.cor || '#123524' }}
                  >
                    {tag.nome}
                  </span>
                  {!tag.ativa && <span className="text-[10px] font-medium text-[#6e8d77]">Arquivada</span>}
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setTagEditingId(tag.id)
                      setTagNome(tag.nome)
                      setTagCor(tag.cor || COLOR_PRESETS[1])
                    }}
                    className="rounded-full p-2 text-[#5b7563] hover:bg-[#f3f7f2] hover:text-[#123524] cursor-pointer"
                    title="Editar"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void onToggleTagAtiva(tag.id, !tag.ativa)}
                    className="rounded-full p-2 text-[#5b7563] hover:bg-[#f3f7f2] hover:text-[#123524] cursor-pointer"
                    title={tag.ativa ? 'Arquivar' : 'Reativar'}
                  >
                    {tag.ativa ? <Archive className="h-4 w-4" /> : <RotateCcw className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Contas Section */}
      {subTab === 'contas' && (
        <section className="rounded-[28px] border border-[#e0e8df] bg-white p-5 shadow-[0_6px_24px_rgba(18,53,36,0.04)] space-y-5">
          <form onSubmit={submitConta} className="space-y-3 rounded-2xl bg-[#f3f7f2] p-4">
            <h3 className="text-sm font-bold text-[#123524]">
              {contaEditingId ? 'Editar conta' : 'Nova conta'}
            </h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <input
                type="text"
                required
                value={contaNome}
                onChange={(e) => setContaNome(e.target.value)}
                placeholder="Ex.: Conta Principal, Carteira"
                className="rounded-2xl border border-[#e0e8df] bg-white px-4 py-2.5 text-sm text-[#123524] outline-none focus:border-[#123524] sm:col-span-2"
              />
              <input
                type="text"
                inputMode="decimal"
                value={contaSaldo}
                onChange={(e) => setContaSaldo(e.target.value)}
                placeholder="Saldo inicial"
                className="rounded-2xl border border-[#e0e8df] bg-white px-4 py-2.5 text-sm tabular-nums text-[#123524] outline-none focus:border-[#123524]"
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-2">
                {COLOR_PRESETS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setContaCor(c)}
                    className={`h-6 w-6 rounded-full cursor-pointer transition ${
                      contaCor === c ? 'ring-2 ring-[#123524] ring-offset-2' : 'opacity-85 hover:opacity-100'
                    }`}
                    style={{ backgroundColor: c }}
                    aria-label={`Cor ${c}`}
                  />
                ))}
              </div>
              <div className="flex items-center gap-2">
                {contaEditingId && (
                  <button
                    type="button"
                    onClick={() => {
                      setContaEditingId(null)
                      setContaNome('')
                      setContaSaldo('0,00')
                    }}
                    className="rounded-full border border-[#d9e4d7] bg-white px-3.5 py-2 text-xs font-semibold text-[#5b7563] cursor-pointer"
                  >
                    Cancelar
                  </button>
                )}
                <button
                  type="submit"
                  className="flex items-center gap-1.5 rounded-full bg-[#123524] px-4 py-2 text-xs font-bold text-[#d4f97a] hover:bg-[#194731] cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  {contaEditingId ? 'Salvar' : 'Adicionar'}
                </button>
              </div>
            </div>
          </form>

          <div className="divide-y divide-[#eef3ed]">
            {contas.map((conta) => (
              <div
                key={conta.id}
                className={`flex items-center justify-between gap-3 py-3 ${conta.ativa ? '' : 'opacity-55'}`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className="h-4 w-4 shrink-0 rounded-full"
                    style={{ backgroundColor: conta.cor || '#123524' }}
                  />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#123524]">
                      {conta.nome}
                      {!conta.ativa ? ' (Arquivada)' : ''}
                    </p>
                    <p className="text-xs tabular-nums text-[#6e8d77]">
                      Saldo inicial: {formatCurrency(conta.saldo_inicial)}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setContaEditingId(conta.id)
                      setContaNome(conta.nome)
                      setContaSaldo(conta.saldo_inicial.toFixed(2).replace('.', ','))
                      setContaCor(conta.cor || COLOR_PRESETS[0])
                    }}
                    className="rounded-full p-2 text-[#5b7563] hover:bg-[#f3f7f2] hover:text-[#123524] cursor-pointer"
                    title="Editar"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void onToggleContaAtiva(conta.id, !conta.ativa)}
                    className="rounded-full p-2 text-[#5b7563] hover:bg-[#f3f7f2] hover:text-[#123524] cursor-pointer"
                    title={conta.ativa ? 'Arquivar' : 'Reativar'}
                  >
                    {conta.ativa ? <Archive className="h-4 w-4" /> : <RotateCcw className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Notificações */}
      <section className="rounded-[28px] border border-[#e0e8df] bg-white p-5 shadow-[0_6px_24px_rgba(18,53,36,0.04)] space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-[#123524]">
              {nativeAndroid ? 'Notificações' : 'Notificações (Web Push)'}
            </h3>
            <p className="text-xs text-[#6e8d77]">
              {nativeAndroid
                ? 'No app Android, as pendências vencidas abrem automaticamente ao entrar. Alertas em segundo plano entram na próxima versão.'
                : 'Receba avisos quando um lançamento fixo chegar na data.'}
            </p>
          </div>
          {!nativeAndroid && isPushSupported() && (
            <button
              type="button"
              disabled={pushBusy}
              onClick={pushEndpoint ? handleDisablePush : handleEnablePush}
              className={`flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition cursor-pointer ${
                pushEndpoint
                  ? 'border border-[#d9e4d7] bg-[#f3f7f2] text-[#123524] hover:bg-[#e5eee3]'
                  : 'bg-[#d4f97a] text-[#123524] hover:bg-[#c5ee64]'
              }`}
            >
              {pushEndpoint ? <BellOff className="h-4 w-4" /> : <Bell className="h-4 w-4" />}
              {pushEndpoint ? 'Desativar' : 'Ativar'}
            </button>
          )}
        </div>
        {!nativeAndroid && !isPushSupported() && (
          <p className="text-xs text-amber-700">Este navegador não suporta Web Push.</p>
        )}
        {pushMsg && <p className="text-xs font-semibold text-[#1c7c4a]">{pushMsg}</p>}
        {pushErr && <p className="text-xs font-semibold text-rose-700">{pushErr}</p>}
      </section>

      {/* Backup / Exportação */}
      <section className="rounded-[28px] border border-[#e0e8df] bg-white p-5 shadow-[0_6px_24px_rgba(18,53,36,0.04)] space-y-3">
        <div>
          <h3 className="text-sm font-bold text-[#123524]">Backup e exportação</h3>
          <p className="text-xs text-[#6e8d77]">
            Salve uma cópia periódica do seu histórico financeiro de 2027.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            disabled={exportBusy !== null}
            onClick={() => void handleExportCsv()}
            className="flex items-center gap-2 rounded-full border border-[#d9e4d7] bg-[#f3f7f2] px-4 py-2.5 text-xs font-bold text-[#123524] hover:bg-[#e5eee3] disabled:opacity-60 cursor-pointer"
          >
            <Download className="h-4 w-4" />
            {exportBusy === 'csv' ? 'Exportando...' : 'Exportar CSV'}
          </button>
          <button
            type="button"
            disabled={exportBusy !== null}
            onClick={() => void handleExportJson()}
            className="flex items-center gap-2 rounded-full border border-[#d9e4d7] bg-[#f3f7f2] px-4 py-2.5 text-xs font-bold text-[#123524] hover:bg-[#e5eee3] disabled:opacity-60 cursor-pointer"
          >
            <Download className="h-4 w-4" />
            {exportBusy === 'json' ? 'Exportando...' : 'Exportar JSON completo'}
          </button>
        </div>
        {exportMsg && <p className="text-xs font-semibold text-[#1c7c4a]">{exportMsg}</p>}
        {exportErr && <p className="text-xs font-semibold text-rose-700">{exportErr}</p>}
      </section>

      {/* Conta / Modo */}
      <section className="rounded-[28px] border border-[#e0e8df] bg-white p-5 shadow-[0_6px_24px_rgba(18,53,36,0.04)] flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-[#123524]">
            {isDemoMode ? 'Modo local (demonstração)' : 'Conectado ao Supabase'}
          </h3>
          <p className="text-xs text-[#6e8d77]">
            {isDemoMode
              ? 'Dados salvos no navegador. Configure VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY (publishable/anon).'
              : `Usuário: ${userEmail ?? 'autenticado'} (isolado por RLS)`}
          </p>
        </div>

        {isDemoMode && onResetDemo && (
          <button
            type="button"
            onClick={() => setConfirmResetOpen(true)}
            className="rounded-full border border-[#d9e4d7] bg-[#f3f7f2] px-4 py-2 text-xs font-bold text-[#123524] hover:bg-[#e5eee3] cursor-pointer"
          >
            Restaurar demo
          </button>
        )}

        {!isDemoMode && onSignOut && (
          <button
            type="button"
            onClick={() => void onSignOut()}
            className="flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100 cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
            Sair
          </button>
        )}
      </section>

      <ConfirmDialog
        open={confirmResetOpen}
        title="Restaurar dados de exemplo?"
        description="Isso vai substituir os dados locais atuais pelos registros padrão de demonstração."
        confirmLabel="Restaurar"
        cancelLabel="Cancelar"
        variant="danger"
        onConfirm={() => {
          setConfirmResetOpen(false)
          onResetDemo?.()
        }}
        onCancel={() => setConfirmResetOpen(false)}
      />
    </div>
  )
}