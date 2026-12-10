create extension if not exists "pgcrypto";

create table if not exists public.campanhas (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  descricao text,
  mestre_id uuid not null,
  versao_regra text not null default '2014' check (versao_regra in ('2014', '2024')),
  codigo_convite text not null unique,
  criado_em timestamptz not null default now()
);

create table if not exists public.participantes (
  id uuid primary key default gen_random_uuid(),
  campanha_id uuid not null references public.campanhas(id) on delete cascade,
  usuario_id uuid not null,
  papel text not null default 'jogador' check (papel in ('mestre', 'jogador')),
  entrou_em timestamptz not null default now(),
  unique (campanha_id, usuario_id)
);

create table if not exists public.personagens (
  id uuid primary key default gen_random_uuid(),
  campanha_id uuid not null references public.campanhas(id) on delete cascade,
  jogador_id uuid not null,
  nome text not null,
  raca_especie text not null,
  classe text not null,
  nivel integer not null default 1 check (nivel between 1 and 20),
  antecedente text,
  forca integer not null default 10 check (forca between 1 and 30),
  destreza integer not null default 10 check (destreza between 1 and 30),
  constituicao integer not null default 10 check (constituicao between 1 and 30),
  inteligencia integer not null default 10 check (inteligencia between 1 and 30),
  sabedoria integer not null default 10 check (sabedoria between 1 and 30),
  carisma integer not null default 10 check (carisma between 1 and 30),
  pv_max integer not null default 10,
  pv_atual integer not null default 10,
  ca integer not null default 10,
  deslocamento integer not null default 30,
  inventario jsonb not null default '[]'::jsonb,
  criado_em timestamptz not null default now()
);

create table if not exists public.rolagens (
  id uuid primary key default gen_random_uuid(),
  campanha_id uuid not null references public.campanhas(id) on delete cascade,
  personagem_id uuid references public.personagens(id) on delete set null,
  autor_id uuid not null,
  expressao text not null,
  resultado_total integer not null,
  detalhes jsonb not null default '{}'::jsonb,
  criado_em timestamptz not null default now()
);