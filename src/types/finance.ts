export type TipoLancamento = 'entrada' | 'gasto'

export type FrequenciaFixo = 'diario' | 'semanal' | 'mensal' | 'quinto_dia_util'

export type StatusLancamento = 'confirmado' | 'pendente'

export type BarRangeOption = '3m' | '6m' | '12m' | '2027' | '2026'

export interface Conta {
  id: string
  user_id: string
  nome: string
  saldo_inicial: number
  cor?: string | null
  ativa: boolean
  criado_em: string
}

export interface Categoria {
  id: string
  user_id: string
  nome: string
  tipo: TipoLancamento
  cor?: string | null
  icone?: string | null
  ativa: boolean
  criado_em: string
}

export interface Tag {
  id: string
  user_id: string
  nome: string
  cor?: string | null
  ativa: boolean
  criado_em: string
}

export interface Lancamento {
  id: string
  user_id: string
  tipo: TipoLancamento
  valor: number
  descricao: string
  data_lancamento: string // YYYY-MM-DD
  data_base?: string | null // YYYY-MM-DD (used for fixed items to preserve anchor day)
  status: StatusLancamento
  eh_fixo: boolean
  frequencia?: FrequenciaFixo | null
  categoria_id: string
  tag_id?: string | null
  conta_id: string
  criado_em: string
}

export interface PushSubscriptionRecord {
  id: string
  user_id: string
  endpoint: string
  p256dh: string
  auth: string
  dispositivo?: string | null
  criado_em: string
}

export interface LancamentoInput {
  tipo: TipoLancamento
  valor: number
  descricao: string
  data_lancamento: string
  eh_fixo: boolean
  frequencia?: FrequenciaFixo | null
  parcelas?: number | null // Used only on creation when eh_fixo is false (>= 2)
  categoria_id: string
  tag_id?: string | null
  conta_id: string
  ajustar_data_base?: boolean
}

export const FREQUENCIA_LABELS: Record<FrequenciaFixo, string> = {
  diario: 'Diariamente',
  semanal: 'Semanalmente',
  mensal: 'Mensalmente',
  quinto_dia_util: 'Todo 5º dia útil',
}

export const COLOR_PRESETS = [
  '#123524', // forest
  '#0f766e', // teal
  '#059669', // emerald
  '#16a34a', // green
  '#65a30d', // lime dark
  '#0891b2', // cyan
  '#0284c7', // sky
  '#2563eb', // blue
  '#1d4ed8', // royal blue
  '#4f46e5', // indigo
  '#7c3aed', // violet
  '#9333ea', // purple
  '#c026d3', // fuchsia
  '#db2777', // pink
  '#e11d48', // rose
  '#dc2626', // red
  '#b91c1c', // crimson
  '#ea580c', // orange
  '#c2410c', // rust
  '#d97706', // gold
  '#ca8a04', // amber
  '#92400e', // brown
  '#475569', // slate
  '#1e293b', // charcoal
]