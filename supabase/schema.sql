-- ============================================================================
-- Finanças 2027 - Schema Supabase (5 tabelas aprovadas no planejamento)
-- Execute este arquivo manualmente no SQL Editor do Supabase quando desejar.
-- ============================================================================

create extension if not exists pgcrypto;

-- 1. contas
create table if not exists public.contas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  nome text not null,
  saldo_inicial numeric(12,2) not null default 0,
  cor text,
  ativa boolean not null default true,
  criado_em timestamptz not null default now()
);

-- 2. categorias
create table if not exists public.categorias (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  nome text not null,
  tipo text not null check (tipo in ('entrada', 'gasto')),
  cor text,
  ativa boolean not null default true,
  criado_em timestamptz not null default now()
);

-- 3. tags
create table if not exists public.tags (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  nome text not null,
  cor text,
  ativa boolean not null default true,
  criado_em timestamptz not null default now()
);

-- 4. lancamentos
create table if not exists public.lancamentos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  tipo text not null check (tipo in ('entrada', 'gasto')),
  valor numeric(12,2) not null check (valor > 0),
  descricao text not null,
  data_lancamento date not null,
  data_base date,
  status text not null default 'confirmado' check (status in ('confirmado', 'pendente')),
  eh_fixo boolean not null default false,
  frequencia text check (frequencia in ('diario', 'semanal', 'mensal', 'quinto_dia_util')),
  categoria_id uuid not null references public.categorias(id),
  tag_id uuid references public.tags(id),
  conta_id uuid not null references public.contas(id),
  criado_em timestamptz not null default now()
);

create index if not exists idx_lancamentos_user_data
  on public.lancamentos (user_id, data_lancamento desc);

create index if not exists idx_lancamentos_pendentes
  on public.lancamentos (user_id, status, data_lancamento);

-- 5. push_subscriptions
create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  dispositivo text,
  criado_em timestamptz not null default now()
);

-- ============================================================================
-- Row Level Security (isolamento total por user_id)
-- ============================================================================

alter table public.contas enable row level security;
alter table public.categorias enable row level security;
alter table public.tags enable row level security;
alter table public.lancamentos enable row level security;
alter table public.push_subscriptions enable row level security;

create policy "contas_own" on public.contas
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "categorias_own" on public.categorias
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "tags_own" on public.tags
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "lancamentos_own" on public.lancamentos
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "push_subscriptions_own" on public.push_subscriptions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
