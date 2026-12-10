-- Expansão completa: slots de magia, condições, exaustão, diário de campanha e cenas do mapa

alter table public.personagens
  add column if not exists espacos_magia jsonb not null default '{}'::jsonb,
  add column if not exists condicoes jsonb not null default '[]'::jsonb,
  add column if not exists exaustao integer not null default 0 check (exaustao between 0 and 6);

create table if not exists public.notas_campanha (
  id uuid primary key default gen_random_uuid(),
  campanha_id uuid not null references public.campanhas(id) on delete cascade,
  autor_id uuid not null,
  titulo text not null,
  conteudo text not null default '',
  visibilidade text not null default 'publica' check (visibilidade in ('publica', 'mestre')),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create table if not exists public.cenas_mapa (
  id uuid primary key default gen_random_uuid(),
  campanha_id uuid not null references public.campanhas(id) on delete cascade,
  nome text not null,
  mapa_url text,
  estado jsonb not null default '{}'::jsonb,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create index if not exists idx_participantes_usuario_id on public.participantes (usuario_id);
create index if not exists idx_notas_campanha_campanha_id on public.notas_campanha (campanha_id, atualizado_em desc);
create index if not exists idx_cenas_mapa_campanha_id on public.cenas_mapa (campanha_id, atualizado_em desc);
