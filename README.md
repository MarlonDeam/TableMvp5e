# TableMvp5e

Mesa virtual e gerenciador de campanhas para **D&D 5e** com backend em Express + Supabase e frontend em React + Vite + Tailwind CSS.

## Estrutura

- `backend/` — API REST em Express (`src/server.ts`) conectada ao Supabase (`src/lib/supabase.ts`).
- `frontend/` — Aplicação React + Vite (`Dashboard`, `Campanhas`, `Personagens`, `Rolador de Dados`, `Escudo do Mestre` e `Wiki`).
- `database/migrations/` — Migrations SQL para PostgreSQL/Supabase (`001_initial_schema.sql`, `002_character_sheet_fields.sql`, `003_full_features.sql`).

## Configuração e Execução

### 1. Banco de Dados (Supabase)
Execute as migrations em ordem no SQL Editor do Supabase:
1. `database/migrations/001_initial_schema.sql`
2. `database/migrations/002_character_sheet_fields.sql`
3. `database/migrations/003_full_features.sql`

### 2. Backend
```bash
cd backend
cp .env.example .env
# Preencha SUPABASE_URL, SUPABASE_ANON_KEY e SUPABASE_SERVICE_ROLE_KEY no .env
npm install
npm run dev
```
Scripts disponíveis:
- `npm run dev` — servidor em desenvolvimento (`http://localhost:3001`)
- `npm run build` — compila TypeScript para `dist/`
- `npm test` — executa os testes unitários

### 3. Frontend
```bash
cd frontend
npm install
npm run dev
```
Opcionalmente configure `VITE_API_URL` no `.env` do frontend (padrão: `http://localhost:3001`).

Scripts disponíveis:
- `npm run dev` — servidor Vite (`http://localhost:5173`)
- `npm run lint` — verificação com `oxlint`
- `npm run build` — checagem de tipos e build de produção
