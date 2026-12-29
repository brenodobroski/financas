import { Categoria, Conta, Lancamento, Tag } from '../types/finance'
import { addDaysIso, monthKeyFromIso, shiftMonthKey, todayIso } from '../utils/dates'
import { getFifthBusinessDay } from '../utils/holidays'

export interface LocalDataset {
  contas: Conta[]
  categorias: Categoria[]
  tags: Tag[]
  lancamentos: Lancamento[]
}

const DEMO_USER = 'local-demo-user'

export function createSeedData(): LocalDataset {
  const now = new Date().toISOString()
  const today = todayIso()
  const currentMonth = monthKeyFromIso(today)
  const prev1 = shiftMonthKey(currentMonth, -1)
  const prev2 = shiftMonthKey(currentMonth, -2)
  const prev3 = shiftMonthKey(currentMonth, -3)

  const [curYear, curMonthNum] = currentMonth.split('-').map(Number)
  const fifthBD = getFifthBusinessDay(curYear, curMonthNum)

  const contas: Conta[] = [
    { id: 'conta-principal', user_id: DEMO_USER, nome: 'Conta Principal', saldo_inicial: 3500, cor: '#0f766e', ativa: true, criado_em: now },
    { id: 'conta-reserva', user_id: DEMO_USER, nome: 'Reserva', saldo_inicial: 12000, cor: '#2563eb', ativa: true, criado_em: now },
    { id: 'conta-carteira', user_id: DEMO_USER, nome: 'Carteira', saldo_inicial: 250, cor: '#ca8a04', ativa: true, criado_em: now },
  ]

  const categorias: Categoria[] = [
    { id: 'cat-salario', user_id: DEMO_USER, nome: 'Salário', tipo: 'entrada', cor: '#16a34a', icone: 'briefcase', ativa: true, criado_em: now },
    { id: 'cat-extra', user_id: DEMO_USER, nome: 'Renda Extra', tipo: 'entrada', cor: '#0891b2', icone: 'trending-up', ativa: true, criado_em: now },
    { id: 'cat-moradia', user_id: DEMO_USER, nome: 'Moradia', tipo: 'gasto', cor: '#dc2626', icone: 'home', ativa: true, criado_em: now },
    { id: 'cat-alimentacao', user_id: DEMO_USER, nome: 'Alimentação', tipo: 'gasto', cor: '#ea580c', icone: 'utensils', ativa: true, criado_em: now },
    { id: 'cat-transporte', user_id: DEMO_USER, nome: 'Transporte', tipo: 'gasto', cor: '#2563eb', icone: 'car', ativa: true, criado_em: now },
    { id: 'cat-lazer', user_id: DEMO_USER, nome: 'Lazer', tipo: 'gasto', cor: '#7c3aed', icone: 'gamepad', ativa: true, criado_em: now },
    { id: 'cat-saude', user_id: DEMO_USER, nome: 'Saúde', tipo: 'gasto', cor: '#db2777', icone: 'heart-pulse', ativa: true, criado_em: now },
  ]

  const tags: Tag[] = [
    { id: 'tag-essencial', user_id: DEMO_USER, nome: 'Essencial', cor: '#0f766e', ativa: true, criado_em: now },
    { id: 'tag-viagem', user_id: DEMO_USER, nome: 'Viagem', cor: '#7c3aed', ativa: true, criado_em: now },
    { id: 'tag-extra', user_id: DEMO_USER, nome: 'Extra', cor: '#ca8a04', ativa: true, criado_em: now },
  ]

  const lancamentos: Lancamento[] = [
    // Previous months (confirmed)
    { id: 'l-p3-sal', user_id: DEMO_USER, tipo: 'entrada', valor: 5800, descricao: 'Salário mensal', data_lancamento: `${prev3}-06`, data_base: `${prev3}-06`, status: 'confirmado', eh_fixo: true, frequencia: 'quinto_dia_util', categoria_id: 'cat-salario', tag_id: null, conta_id: 'conta-principal', criado_em: now },
    { id: 'l-p3-mor', user_id: DEMO_USER, tipo: 'gasto', valor: 1650, descricao: 'Aluguel e condomínio', data_lancamento: `${prev3}-10`, data_base: `${prev3}-10`, status: 'confirmado', eh_fixo: true, frequencia: 'mensal', categoria_id: 'cat-moradia', tag_id: 'tag-essencial', conta_id: 'conta-principal', criado_em: now },
    { id: 'l-p3-ali', user_id: DEMO_USER, tipo: 'gasto', valor: 1120, descricao: 'Supermercado', data_lancamento: `${prev3}-15`, status: 'confirmado', eh_fixo: false, categoria_id: 'cat-alimentacao', tag_id: 'tag-essencial', conta_id: 'conta-principal', criado_em: now },
    { id: 'l-p3-laz', user_id: DEMO_USER, tipo: 'gasto', valor: 480, descricao: 'Cinema e jantares', data_lancamento: `${prev3}-22`, status: 'confirmado', eh_fixo: false, categoria_id: 'cat-lazer', tag_id: null, conta_id: 'conta-carteira', criado_em: now },

    { id: 'l-p2-sal', user_id: DEMO_USER, tipo: 'entrada', valor: 5800, descricao: 'Salário mensal', data_lancamento: `${prev2}-06`, data_base: `${prev2}-06`, status: 'confirmado', eh_fixo: true, frequencia: 'quinto_dia_util', categoria_id: 'cat-salario', tag_id: null, conta_id: 'conta-principal', criado_em: now },
    { id: 'l-p2-ext', user_id: DEMO_USER, tipo: 'entrada', valor: 900, descricao: 'Freelance site', data_lancamento: `${prev2}-18`, status: 'confirmado', eh_fixo: false, categoria_id: 'cat-extra', tag_id: 'tag-extra', conta_id: 'conta-reserva', criado_em: now },
    { id: 'l-p2-mor', user_id: DEMO_USER, tipo: 'gasto', valor: 1650, descricao: 'Aluguel e condomínio', data_lancamento: `${prev2}-10`, data_base: `${prev2}-10`, status: 'confirmado', eh_fixo: true, frequencia: 'mensal', categoria_id: 'cat-moradia', tag_id: 'tag-essencial', conta_id: 'conta-principal', criado_em: now },
    { id: 'l-p2-ali', user_id: DEMO_USER, tipo: 'gasto', valor: 1280, descricao: 'Supermercado e padaria', data_lancamento: `${prev2}-14`, status: 'confirmado', eh_fixo: false, categoria_id: 'cat-alimentacao', tag_id: 'tag-essencial', conta_id: 'conta-principal', criado_em: now },
    { id: 'l-p2-tra', user_id: DEMO_USER, tipo: 'gasto', valor: 420, descricao: 'Combustível', data_lancamento: `${prev2}-20`, status: 'confirmado', eh_fixo: false, categoria_id: 'cat-transporte', tag_id: null, conta_id: 'conta-principal', criado_em: now },

    { id: 'l-p1-sal', user_id: DEMO_USER, tipo: 'entrada', valor: 5800, descricao: 'Salário mensal', data_lancamento: `${prev1}-06`, data_base: `${prev1}-06`, status: 'confirmado', eh_fixo: true, frequencia: 'quinto_dia_util', categoria_id: 'cat-salario', tag_id: null, conta_id: 'conta-principal', criado_em: now },
    { id: 'l-p1-mor', user_id: DEMO_USER, tipo: 'gasto', valor: 1650, descricao: 'Aluguel e condomínio', data_lancamento: `${prev1}-10`, data_base: `${prev1}-10`, status: 'confirmado', eh_fixo: true, frequencia: 'mensal', categoria_id: 'cat-moradia', tag_id: 'tag-essencial', conta_id: 'conta-principal', criado_em: now },
    { id: 'l-p1-ali', user_id: DEMO_USER, tipo: 'gasto', valor: 1090, descricao: 'Supermercado', data_lancamento: `${prev1}-12`, status: 'confirmado', eh_fixo: false, categoria_id: 'cat-alimentacao', tag_id: 'tag-essencial', conta_id: 'conta-principal', criado_em: now },
    { id: 'l-p1-sau', user_id: DEMO_USER, tipo: 'gasto', valor: 350, descricao: 'Farmácia e consulta', data_lancamento: `${prev1}-17`, status: 'confirmado', eh_fixo: false, categoria_id: 'cat-saude', tag_id: 'tag-essencial', conta_id: 'conta-principal', criado_em: now },
    { id: 'l-p1-laz', user_id: DEMO_USER, tipo: 'gasto', valor: 640, descricao: 'Passeio fim de semana', data_lancamento: `${prev1}-25`, status: 'confirmado', eh_fixo: false, categoria_id: 'cat-lazer', tag_id: 'tag-viagem', conta_id: 'conta-reserva', criado_em: now },

    // Current month (confirmed)
    { id: 'l-cur-sal', user_id: DEMO_USER, tipo: 'entrada', valor: 5800, descricao: 'Salário mensal', data_lancamento: fifthBD, data_base: fifthBD, status: 'confirmado', eh_fixo: true, frequencia: 'quinto_dia_util', categoria_id: 'cat-salario', tag_id: null, conta_id: 'conta-principal', criado_em: now },
    { id: 'l-cur-ali', user_id: DEMO_USER, tipo: 'gasto', valor: 980, descricao: 'Compras do mês', data_lancamento: addDaysIso(today, -6), status: 'confirmado', eh_fixo: false, categoria_id: 'cat-alimentacao', tag_id: 'tag-essencial', conta_id: 'conta-principal', criado_em: now },
    { id: 'l-cur-tra', user_id: DEMO_USER, tipo: 'gasto', valor: 310, descricao: 'Combustível e Uber', data_lancamento: addDaysIso(today, -4), status: 'confirmado', eh_fixo: false, categoria_id: 'cat-transporte', tag_id: null, conta_id: 'conta-principal', criado_em: now },
    { id: 'l-cur-laz', user_id: DEMO_USER, tipo: 'gasto', valor: 120, descricao: 'Lanche e café', data_lancamento: addDaysIso(today, -2), status: 'confirmado', eh_fixo: false, categoria_id: 'cat-lazer', tag_id: null, conta_id: 'conta-carteira', criado_em: now },

    // Due fixed item (pendente) so user can immediately experience the confirmation/snooze modal
    { id: 'l-cur-pend-1', user_id: DEMO_USER, tipo: 'gasto', valor: 1650, descricao: 'Aluguel e condomínio', data_lancamento: today, data_base: today, status: 'pendente', eh_fixo: true, frequencia: 'mensal', categoria_id: 'cat-moradia', tag_id: 'tag-essencial', conta_id: 'conta-principal', criado_em: now },
  ]

  return { contas, categorias, tags, lancamentos }
}