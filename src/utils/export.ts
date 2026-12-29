import { Categoria, Conta, Lancamento, Tag } from '../types/finance'
import { todayIso } from './dates'

function downloadBlob(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

export function exportBackupJson(data: {
  contas: Conta[]
  categorias: Categoria[]
  tags: Tag[]
  lancamentos: Lancamento[]
}) {
  const payload = {
    exportado_em: new Date().toISOString(),
    versao: 1,
    ...data,
  }
  downloadBlob(
    JSON.stringify(payload, null, 2),
    `financas-backup-${todayIso()}.json`,
    'application/json;charset=utf-8',
  )
}

function csvEscape(value: string | number | boolean | null | undefined): string {
  const str = String(value ?? '')
  if (str.includes(';') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`
  }
  return str
}

export function exportLancamentosCsv(
  lancamentos: Lancamento[],
  contas: Conta[],
  categorias: Categoria[],
  tags: Tag[],
) {
  const contaMap = new Map(contas.map((c) => [c.id, c.nome]))
  const catMap = new Map(categorias.map((c) => [c.id, c.nome]))
  const tagMap = new Map(tags.map((t) => [t.id, t.nome]))

  const header = [
    'Data',
    'Data Base',
    'Status',
    'Tipo',
    'Valor',
    'Descrição',
    'Fixo',
    'Frequência',
    'Categoria',
    'Tag',
    'Conta',
  ]

  const rows = lancamentos.map((l) => [
    l.data_lancamento,
    l.data_base ?? '',
    l.status,
    l.tipo,
    l.valor.toFixed(2).replace('.', ','),
    l.descricao,
    l.eh_fixo ? 'sim' : 'nao',
    l.frequencia ?? '',
    catMap.get(l.categoria_id) ?? '',
    l.tag_id ? (tagMap.get(l.tag_id) ?? '') : '',
    contaMap.get(l.conta_id) ?? '',
  ])

  const csv = '\uFEFF' + [header, ...rows].map((row) => row.map(csvEscape).join(';')).join('\n')
  downloadBlob(csv, `financas-lancamentos-${todayIso()}.csv`, 'text/csv;charset=utf-8')
}
