-- Sincroniza colunas estendidas da ficha completa de D&D 5e em public.personagens
alter table public.personagens
  add column if not exists nome_jogador text,
  add column if not exists tendencia text,
  add column if not exists xp integer not null default 0 check (xp >= 0),
  add column if not exists inspiracao integer not null default 0 check (inspiracao >= 0),
  add column if not exists pv_temporarios integer not null default 0 check (pv_temporarios >= 0),
  add column if not exists dados_vida text not null default '1d8',
  add column if not exists testes_morte jsonb not null default '{"sucessos": 0, "fracassos": 0}'::jsonb,
  add column if not exists proficiencias_tr jsonb not null default '[]'::jsonb,
  add column if not exists pericias_treinadas jsonb not null default '[]'::jsonb,
  add column if not exists tracos_personalidade text,
  add column if not exists ideais text,
  add column if not exists ligacoes text,
  add column if not exists defeitos text,
  add column if not exists idiomas_proficiencias text,
  add column if not exists caracteristicas_habilidades text,
  add column if not exists ataques_magias jsonb not null default '[]'::jsonb,
  add column if not exists moedas jsonb not null default '{"pc": 0, "pp": 0, "pe": 0, "po": 0, "pl": 0}'::jsonb,
  add column if not exists aparencia jsonb not null default '{}'::jsonb,
  add column if not exists conjuracao jsonb not null default '{}'::jsonb;

create index if not exists idx_personagens_campanha_id on public.personagens (campanha_id);
create index if not exists idx_rolagens_campanha_criado_em on public.rolagens (campanha_id, criado_em desc);
