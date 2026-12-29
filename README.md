# Finanças 2027 (PWA)

Aplicativo web progressivo (PWA) mobile-first para controle financeiro pessoal em 2027, preparado para **Supabase** (PostgreSQL + Auth + RLS) e **Cloudflare Workers com Static Assets**.

## Como rodar localmente

```bash
npm install
npm run dev
```

Sem variáveis de ambiente configuradas, o app roda automaticamente em **modo local (demonstração)** com dados salvos no `localStorage` do navegador, permitindo testar todas as telas, gráficos e fluxos imediatamente.

## Conectar ao Supabase

1. Crie um projeto no Supabase.
2. Revise e execute [supabase/schema.sql](supabase/schema.sql) no **SQL Editor** do Supabase (nenhuma alteração é feita automaticamente no banco).
3. Copie `.env.example` para `.env.local` e preencha `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`.
4. Reinicie o servidor (`npm run dev`). O app passa a exibir tela de login e sincronizar com isolamento total por `user_id` (RLS).

## O que está implementado

- **Início**: saldo total consolidado, discriminação por conta, seletor de mês, gráfico de pizza (gastos por categoria com valor e `%`) e gráfico de barras (Ganhos vs. Gastos com seletor `Últimos 3 meses`, `Últimos 6 meses`, `Últimos 12 meses` [padrão], `2027` e `2026`).
- **Lançamentos**: listagem com filtros (mês, busca, tipo, status, conta, categoria e tag), botão de confirmação inline para pendentes e modal **Novo lançamento** na ordem definida: Tipo → Valor → Descrição → Data → Fixo (+ Frequência) → Categoria → Tag (opcional, 1 por lançamento) → Conta.
- **Lançamentos fixos e 5º dia útil**:
  - Todo fixo nasce `pendente` (com `data_base = data_lancamento`).
  - Ao abrir o app com pendências vencidas/de hoje, exibe modal com **Já recebi / Ainda não recebi** (entrada) ou **Já paguei / Ainda não paguei** (gasto).
  - Opções de adiamento: Amanhã, Em 3 dias, Em 7 dias ou Escolher data.
  - Para `mensal` e `semanal`, exibe o checkbox **"Ajustar esse dia para os movimentos futuros"** (desmarcado por padrão) tanto ao adiar quanto ao editar a data manualmente.
  - Cálculo do **5º dia útil** em código (`src/utils/holidays.ts`), considerando **segunda a sábado** e pulando apenas domingos e feriados nacionais obrigatórios (inclui Sexta-feira Santa e 20/11 Consciência Negra; sem Carnaval e Corpus Christi).
- **Configurações**: CRUD com arquivamento (`ativa`) para Categorias, Tags e Contas, ativação de Web Push (`push_subscriptions`), backup/exportação **CSV** e **JSON**, e status da conta.
- **Cloudflare Workers + Cron Trigger**: configurado em `wrangler.jsonc` e `worker/index.ts` com ping diário para evitar pausa de 7 dias do plano gratuito do Supabase.
