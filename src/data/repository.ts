import {
  Categoria,
  Conta,
  Lancamento,
  LancamentoInput,
  PushSubscriptionRecord,
  Tag,
  TipoLancamento,
} from '../types/finance'
import { addMonthsWithAnchor, calculateNextOccurrence } from '../utils/dates'
import { WebPushKeys } from '../utils/push'
import { createSeedData, LocalDataset } from './seed'
import { isSupabaseConfigured, supabase } from './supabase'

const STORAGE_KEY = 'financas-2027-local-data-v1'
const PUSH_STORAGE_KEY = 'financas-2027-local-push-v1'

export interface InstallmentItem {
  numero: number
  total: number
  valor: number
  data: string // YYYY-MM-DD
}

/**
 * Splits totalValue into integer cents across `count` monthly installments,
 * assigning any remainder cents to the FIRST installment (exact sum preserved).
 */
export function calculateInstallments(
  totalValue: number,
  firstDateIso: string,
  count: number,
): InstallmentItem[] {
  const safeCount = Math.floor(count)
  if (!Number.isFinite(totalValue) || totalValue <= 0 || safeCount < 2) return []

  const totalCents = Math.round(totalValue * 100)
  if (totalCents < safeCount) return []

  const baseCents = Math.floor(totalCents / safeCount)
  const remainderCents = totalCents - baseCents * safeCount

  return Array.from({ length: safeCount }, (_, i) => {
    const cents = i === 0 ? baseCents + remainderCents : baseCents
    return {
      numero: i + 1,
      total: safeCount,
      valor: cents / 100,
      data: addMonthsWithAnchor(firstDateIso, firstDateIso, i),
    }
  })
}

function uuid(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID()
  }
  return 'id-' + Math.random().toString(36).slice(2) + '-' + Date.now().toString(36)
}

function readLocal(): LocalDataset {
  const raw = localStorage.getItem(STORAGE_KEY)
  if (!raw) {
    const seed = createSeedData()
    localStorage.setItem(STORAGE_KEY, JSON.stringify(seed))
    return seed
  }
  try {
    return JSON.parse(raw) as LocalDataset
  } catch {
    const seed = createSeedData()
    localStorage.setItem(STORAGE_KEY, JSON.stringify(seed))
    return seed
  }
}

function writeLocal(data: LocalDataset) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
}

export function resetLocalDemoData(): LocalDataset {
  const seed = createSeedData()
  writeLocal(seed)
  return seed
}

export interface AllFinanceData {
  contas: Conta[]
  categorias: Categoria[]
  tags: Tag[]
  lancamentos: Lancamento[]
}

export async function loadAllData(userId: string): Promise<AllFinanceData> {
  if (isSupabaseConfigured && supabase) {
    const [contasRes, categoriasRes, tagsRes, lancamentosRes] = await Promise.all([
      supabase.from('contas').select('*').order('criado_em', { ascending: true }),
      supabase.from('categorias').select('*').order('nome', { ascending: true }),
      supabase.from('tags').select('*').order('nome', { ascending: true }),
      supabase
        .from('lancamentos')
        .select('*')
        .order('data_lancamento', { ascending: false })
        .order('criado_em', { ascending: false }),
    ])

    if (contasRes.error) throw contasRes.error
    if (categoriasRes.error) throw categoriasRes.error
    if (tagsRes.error) throw tagsRes.error
    if (lancamentosRes.error) throw lancamentosRes.error

    return {
      contas: (contasRes.data ?? []).map((c) => ({ ...c, saldo_inicial: Number(c.saldo_inicial) })),
      categorias: categoriasRes.data ?? [],
      tags: tagsRes.data ?? [],
      lancamentos: (lancamentosRes.data ?? []).map((l) => ({ ...l, valor: Number(l.valor) })),
    }
  }

  void userId
  return readLocal()
}

// --- Contas ---
export async function saveConta(
  userId: string,
  input: { id?: string; nome: string; saldo_inicial: number; cor?: string | null; ativa?: boolean },
): Promise<Conta> {
  if (isSupabaseConfigured && supabase) {
    if (input.id) {
      const { data, error } = await supabase
        .from('contas')
        .update({
          nome: input.nome,
          saldo_inicial: input.saldo_inicial,
          cor: input.cor ?? null,
          ...(input.ativa !== undefined ? { ativa: input.ativa } : {}),
        })
        .eq('id', input.id)
        .select()
        .single()
      if (error) throw error
      return { ...data, saldo_inicial: Number(data.saldo_inicial) }
    }
    const { data, error } = await supabase
      .from('contas')
      .insert({
        user_id: userId,
        nome: input.nome,
        saldo_inicial: input.saldo_inicial,
        cor: input.cor ?? null,
        ativa: true,
      })
      .select()
      .single()
    if (error) throw error
    return { ...data, saldo_inicial: Number(data.saldo_inicial) }
  }

  const db = readLocal()
  if (input.id) {
    const idx = db.contas.findIndex((c) => c.id === input.id)
    if (idx === -1) throw new Error('Conta não encontrada')
    db.contas[idx] = {
      ...db.contas[idx],
      nome: input.nome,
      saldo_inicial: input.saldo_inicial,
      cor: input.cor ?? null,
      ...(input.ativa !== undefined ? { ativa: input.ativa } : {}),
    }
    writeLocal(db)
    return db.contas[idx]
  }
  const nova: Conta = {
    id: uuid(),
    user_id: userId,
    nome: input.nome,
    saldo_inicial: input.saldo_inicial,
    cor: input.cor ?? null,
    ativa: true,
    criado_em: new Date().toISOString(),
  }
  db.contas.push(nova)
  writeLocal(db)
  return nova
}

export async function toggleContaAtiva(id: string, ativa: boolean): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.from('contas').update({ ativa }).eq('id', id)
    if (error) throw error
    return
  }
  const db = readLocal()
  const item = db.contas.find((c) => c.id === id)
  if (item) {
    item.ativa = ativa
    writeLocal(db)
  }
}

// --- Categorias ---
export async function saveCategoria(
  userId: string,
  input: {
    id?: string
    nome: string
    tipo: TipoLancamento
    cor?: string | null
    icone?: string | null
    ativa?: boolean
  },
): Promise<Categoria> {
  if (isSupabaseConfigured && supabase) {
    if (input.id) {
      const { data, error } = await supabase
        .from('categorias')
        .update({
          nome: input.nome,
          tipo: input.tipo,
          cor: input.cor ?? null,
          ...(input.icone !== undefined ? { icone: input.icone || 'tag' } : {}),
          ...(input.ativa !== undefined ? { ativa: input.ativa } : {}),
        })
        .eq('id', input.id)
        .select()
        .single()
      if (error) throw error
      return data
    }
    const { data, error } = await supabase
      .from('categorias')
      .insert({
        user_id: userId,
        nome: input.nome,
        tipo: input.tipo,
        cor: input.cor ?? null,
        icone: input.icone || 'tag',
        ativa: true,
      })
      .select()
      .single()
    if (error) throw error
    return data
  }

  const db = readLocal()
  if (input.id) {
    const idx = db.categorias.findIndex((c) => c.id === input.id)
    if (idx === -1) throw new Error('Categoria não encontrada')
    db.categorias[idx] = {
      ...db.categorias[idx],
      nome: input.nome,
      tipo: input.tipo,
      cor: input.cor ?? null,
      ...(input.icone !== undefined ? { icone: input.icone || 'tag' } : {}),
      ...(input.ativa !== undefined ? { ativa: input.ativa } : {}),
    }
    writeLocal(db)
    return db.categorias[idx]
  }
  const nova: Categoria = {
    id: uuid(),
    user_id: userId,
    nome: input.nome,
    tipo: input.tipo,
    cor: input.cor ?? null,
    icone: input.icone || 'tag',
    ativa: true,
    criado_em: new Date().toISOString(),
  }
  db.categorias.push(nova)
  writeLocal(db)
  return nova
}

export async function toggleCategoriaAtiva(id: string, ativa: boolean): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.from('categorias').update({ ativa }).eq('id', id)
    if (error) throw error
    return
  }
  const db = readLocal()
  const item = db.categorias.find((c) => c.id === id)
  if (item) {
    item.ativa = ativa
    writeLocal(db)
  }
}

// --- Tags ---
export async function saveTag(
  userId: string,
  input: { id?: string; nome: string; cor?: string | null; ativa?: boolean },
): Promise<Tag> {
  if (isSupabaseConfigured && supabase) {
    if (input.id) {
      const { data, error } = await supabase
        .from('tags')
        .update({
          nome: input.nome,
          cor: input.cor ?? null,
          ...(input.ativa !== undefined ? { ativa: input.ativa } : {}),
        })
        .eq('id', input.id)
        .select()
        .single()
      if (error) throw error
      return data
    }
    const { data, error } = await supabase
      .from('tags')
      .insert({
        user_id: userId,
        nome: input.nome,
        cor: input.cor ?? null,
        ativa: true,
      })
      .select()
      .single()
    if (error) throw error
    return data
  }

  const db = readLocal()
  if (input.id) {
    const idx = db.tags.findIndex((t) => t.id === input.id)
    if (idx === -1) throw new Error('Tag não encontrada')
    db.tags[idx] = {
      ...db.tags[idx],
      nome: input.nome,
      cor: input.cor ?? null,
      ...(input.ativa !== undefined ? { ativa: input.ativa } : {}),
    }
    writeLocal(db)
    return db.tags[idx]
  }
  const nova: Tag = {
    id: uuid(),
    user_id: userId,
    nome: input.nome,
    cor: input.cor ?? null,
    ativa: true,
    criado_em: new Date().toISOString(),
  }
  db.tags.push(nova)
  writeLocal(db)
  return nova
}

export async function toggleTagAtiva(id: string, ativa: boolean): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.from('tags').update({ ativa }).eq('id', id)
    if (error) throw error
    return
  }
  const db = readLocal()
  const item = db.tags.find((t) => t.id === id)
  if (item) {
    item.ativa = ativa
    writeLocal(db)
  }
}

// --- Lançamentos ---
export async function createLancamento(userId: string, input: LancamentoInput): Promise<Lancamento> {
  // Installment purchase (fixed number of months, no DB schema change, all start as 'pendente')
  if (!input.eh_fixo && input.parcelas && input.parcelas >= 2) {
    const count = Math.floor(input.parcelas)
    if (count > 120) {
      throw new Error('Escolha entre 2 e 120 parcelas.')
    }
    const schedule = calculateInstallments(input.valor, input.data_lancamento, count)
    if (schedule.length === 0) {
      throw new Error(
        'O valor total é pequeno demais para dividir nessa quantidade de parcelas (mínimo de R$ 0,01 por parcela).',
      )
    }

    const rowsPayload = schedule.map((p) => ({
      user_id: userId,
      tipo: input.tipo,
      valor: p.valor,
      descricao: `${input.descricao} (${p.numero}/${p.total})`,
      data_lancamento: p.data,
      data_base: null,
      status: 'pendente' as const,
      eh_fixo: false,
      frequencia: null,
      categoria_id: input.categoria_id,
      tag_id: input.tag_id || null,
      conta_id: input.conta_id,
    }))

    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.from('lancamentos').insert(rowsPayload).select()
      if (error) throw error
      const first = data[0]
      return { ...first, valor: Number(first.valor) }
    }

    const db = readLocal()
    const nowIso = new Date().toISOString()
    const criados: Lancamento[] = rowsPayload.map((row) => ({
      id: uuid(),
      ...row,
      criado_em: nowIso,
    }))
    db.lancamentos.unshift(...criados)
    writeLocal(db)
    return criados[0]
  }

  // Rule: Fixed entries ALWAYS start as 'pendente' and store data_base = data_lancamento
  const status = input.eh_fixo ? 'pendente' : 'confirmado'
  const data_base = input.eh_fixo ? input.data_lancamento : null
  const frequencia = input.eh_fixo ? (input.frequencia ?? 'mensal') : null

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('lancamentos')
      .insert({
        user_id: userId,
        tipo: input.tipo,
        valor: input.valor,
        descricao: input.descricao,
        data_lancamento: input.data_lancamento,
        data_base,
        status,
        eh_fixo: input.eh_fixo,
        frequencia,
        categoria_id: input.categoria_id,
        tag_id: input.tag_id || null,
        conta_id: input.conta_id,
      })
      .select()
      .single()
    if (error) throw error
    return { ...data, valor: Number(data.valor) }
  }

  const db = readLocal()
  const novo: Lancamento = {
    id: uuid(),
    user_id: userId,
    tipo: input.tipo,
    valor: input.valor,
    descricao: input.descricao,
    data_lancamento: input.data_lancamento,
    data_base,
    status,
    eh_fixo: input.eh_fixo,
    frequencia,
    categoria_id: input.categoria_id,
    tag_id: input.tag_id || null,
    conta_id: input.conta_id,
    criado_em: new Date().toISOString(),
  }
  db.lancamentos.unshift(novo)
  writeLocal(db)
  return novo
}

export async function updateLancamento(
  existing: Lancamento,
  input: LancamentoInput,
): Promise<Lancamento> {
  const frequencia = input.eh_fixo ? (input.frequencia ?? 'mensal') : null

  let nextDataBase: string | null = existing.data_base ?? null
  if (!input.eh_fixo) {
    nextDataBase = null
  } else if (!existing.eh_fixo || !nextDataBase) {
    nextDataBase = input.data_lancamento
  } else if (
    input.data_lancamento !== existing.data_lancamento &&
    (input.ajustar_data_base || frequencia === 'diario' || frequencia === 'quinto_dia_util')
  ) {
    nextDataBase = input.data_lancamento
  }

  const patch = {
    tipo: input.tipo,
    valor: input.valor,
    descricao: input.descricao,
    data_lancamento: input.data_lancamento,
    data_base: nextDataBase,
    eh_fixo: input.eh_fixo,
    frequencia,
    categoria_id: input.categoria_id,
    tag_id: input.tag_id || null,
    conta_id: input.conta_id,
  }

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('lancamentos')
      .update(patch)
      .eq('id', existing.id)
      .select()
      .single()
    if (error) throw error
    return { ...data, valor: Number(data.valor) }
  }

  const db = readLocal()
  const idx = db.lancamentos.findIndex((l) => l.id === existing.id)
  if (idx === -1) throw new Error('Lançamento não encontrado')
  db.lancamentos[idx] = { ...db.lancamentos[idx], ...patch }
  writeLocal(db)
  return db.lancamentos[idx]
}

export async function deleteLancamento(id: string): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.from('lancamentos').delete().eq('id', id)
    if (error) throw error
    return
  }
  const db = readLocal()
  db.lancamentos = db.lancamentos.filter((l) => l.id !== id)
  writeLocal(db)
}

/**
 * Confirms a pending entry:
 * - Updates status to 'confirmado'
 * - If eh_fixo is true, creates the next pending occurrence using data_base + frequencia
 */
export async function confirmLancamento(
  item: Lancamento,
): Promise<{ updated: Lancamento; nextCreated: Lancamento | null }> {
  let nextCreated: Lancamento | null = null

  if (isSupabaseConfigured && supabase) {
    const { data: updated, error: updErr } = await supabase
      .from('lancamentos')
      .update({ status: 'confirmado' })
      .eq('id', item.id)
      .select()
      .single()
    if (updErr) throw updErr

    if (item.eh_fixo && item.frequencia) {
      const { nextDate, nextBase } = calculateNextOccurrence(
        item.data_lancamento,
        item.data_base,
        item.frequencia,
      )
      const { data: inserted, error: insErr } = await supabase
        .from('lancamentos')
        .insert({
          user_id: item.user_id,
          tipo: item.tipo,
          valor: item.valor,
          descricao: item.descricao,
          data_lancamento: nextDate,
          data_base: nextBase,
          status: 'pendente',
          eh_fixo: true,
          frequencia: item.frequencia,
          categoria_id: item.categoria_id,
          tag_id: item.tag_id || null,
          conta_id: item.conta_id,
        })
        .select()
        .single()
      if (insErr) throw insErr
      nextCreated = { ...inserted, valor: Number(inserted.valor) }
    }

    return {
      updated: { ...updated, valor: Number(updated.valor) },
      nextCreated,
    }
  }

  const db = readLocal()
  const idx = db.lancamentos.findIndex((l) => l.id === item.id)
  if (idx === -1) throw new Error('Lançamento não encontrado')
  db.lancamentos[idx] = { ...db.lancamentos[idx], status: 'confirmado' }
  const updated = db.lancamentos[idx]

  if (item.eh_fixo && item.frequencia) {
    const { nextDate, nextBase } = calculateNextOccurrence(
      item.data_lancamento,
      item.data_base,
      item.frequencia,
    )
    nextCreated = {
      id: uuid(),
      user_id: item.user_id,
      tipo: item.tipo,
      valor: item.valor,
      descricao: item.descricao,
      data_lancamento: nextDate,
      data_base: nextBase,
      status: 'pendente',
      eh_fixo: true,
      frequencia: item.frequencia,
      categoria_id: item.categoria_id,
      tag_id: item.tag_id || null,
      conta_id: item.conta_id,
      criado_em: new Date().toISOString(),
    }
    db.lancamentos.unshift(nextCreated)
  }

  writeLocal(db)
  return { updated, nextCreated }
}

/**
 * Postpones a pending entry to newDate.
 * If adjustFuture is true (checkbox checked for mensal/semanal), also updates data_base.
 */
export async function postponeLancamento(
  item: Lancamento,
  newDate: string,
  adjustFuture: boolean,
): Promise<Lancamento> {
  const newBase =
    adjustFuture || !item.data_base || item.frequencia === 'diario' || item.frequencia === 'quinto_dia_util'
      ? newDate
      : item.data_base

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('lancamentos')
      .update({
        data_lancamento: newDate,
        data_base: item.eh_fixo ? newBase : null,
      })
      .eq('id', item.id)
      .select()
      .single()
    if (error) throw error
    return { ...data, valor: Number(data.valor) }
  }

  const db = readLocal()
  const idx = db.lancamentos.findIndex((l) => l.id === item.id)
  if (idx === -1) throw new Error('Lançamento não encontrado')
  db.lancamentos[idx] = {
    ...db.lancamentos[idx],
    data_lancamento: newDate,
    data_base: item.eh_fixo ? newBase : null,
  }
  writeLocal(db)
  return db.lancamentos[idx]
}

// --- Push Subscriptions ---
export async function savePushSubscription(userId: string, keys: WebPushKeys): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.from('push_subscriptions').upsert(
      {
        user_id: userId,
        endpoint: keys.endpoint,
        p256dh: keys.p256dh,
        auth: keys.auth,
        dispositivo: keys.dispositivo,
      },
      { onConflict: 'endpoint' },
    )
    if (error) throw error
    return
  }

  const raw = localStorage.getItem(PUSH_STORAGE_KEY)
  const list: PushSubscriptionRecord[] = raw ? JSON.parse(raw) : []
  const filtered = list.filter((p) => p.endpoint !== keys.endpoint)
  filtered.push({
    id: uuid(),
    user_id: userId,
    ...keys,
    criado_em: new Date().toISOString(),
  })
  localStorage.setItem(PUSH_STORAGE_KEY, JSON.stringify(filtered))
}

export async function removePushSubscription(endpoint: string): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.from('push_subscriptions').delete().eq('endpoint', endpoint)
    if (error) throw error
    return
  }
  const raw = localStorage.getItem(PUSH_STORAGE_KEY)
  const list: PushSubscriptionRecord[] = raw ? JSON.parse(raw) : []
  localStorage.setItem(PUSH_STORAGE_KEY, JSON.stringify(list.filter((p) => p.endpoint !== endpoint)))
}