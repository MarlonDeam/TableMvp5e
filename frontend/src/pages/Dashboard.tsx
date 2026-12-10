import { useEffect, useState } from 'react';
import { BookOpen, Crown, Dices, NotebookPen, Plus, Shield, Sparkles, Swords } from 'lucide-react';
import type { NavTab } from '../components/layout/TopNav';
import { useTable } from '../context/useTable';
import { apiFetch } from '../lib/api';

interface DashboardProps {
  onNavigate: (tab: NavTab) => void;
}

interface CharacterItem {
  id: string;
  nome: string;
  classe: string;
  nivel: number;
}

interface RollItem {
  id: string;
  expressao: string;
  resultado_total: number;
  criado_em: string;
}

export function Dashboard({ onNavigate }: DashboardProps) {
  const { campaigns, activeCampaignId, activeCampaign, actorId, userRole } = useTable();
  const [characters, setCharacters] = useState<CharacterItem[]>([]);
  const [rolls, setRolls] = useState<RollItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function fetchDashboard() {
      try {
        const charPath = activeCampaignId
          ? `/characters?campaignId=${encodeURIComponent(activeCampaignId)}`
          : '/characters';
        const rollPath = activeCampaignId
          ? `/rolls?campaignId=${encodeURIComponent(activeCampaignId)}`
          : '/rolls';

        const [charData, rollData] = await Promise.all([
          apiFetch<CharacterItem[]>(charPath),
          apiFetch<RollItem[]>(rollPath),
        ]);
        if (!active) return;
        setCharacters(charData);
        setRolls(rollData);
        setError(null);
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Erro ao carregar dashboard');
      } finally {
        if (active) setLoading(false);
      }
    }

    void fetchDashboard();
    return () => {
      active = false;
    };
  }, [activeCampaignId, actorId]);

  return (
    <div className="w-full max-w-5xl space-y-6">
      {error && (
        <div className="rounded-xl border border-red-500/45 bg-red-950/50 px-4 py-3 text-sm text-red-200 backdrop-blur-md">
          {error}
        </div>
      )}

      <section className="grimoire-panel rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/35 bg-amber-500/10 px-3 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-amber-300">
            <Sparkles className="h-3 w-3" />
            {activeCampaign ? `Mesa Ativa: ${activeCampaign.nome}` : 'Mesa Virtual D&D 5e'}
          </div>
          <h2 className="font-display text-xl font-bold text-zinc-100">
            Prepare sua aventura, mestre e grupo
          </h2>
          <p className="text-xs sm:text-sm text-zinc-400 max-w-xl">
            Acesse fichas com slots e descanso, rolagens com vantagem em tempo real, diário da
            campanha, escudo tático do mestre e grimório completo.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5 shrink-0">
          {userRole === 'mestre' && (
            <button
              type="button"
              onClick={() => onNavigate('party')}
              className="arcane-btn-primary inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold"
            >
              <Crown className="h-4 w-4" />
              Painel do Mestre
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigate('campaigns')}
            className="arcane-btn-secondary inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold"
          >
            <Plus className="h-4 w-4 text-amber-400" />
            Campanhas &amp; Convite
          </button>
          {userRole === 'mestre' && (
            <button
              type="button"
              onClick={() => onNavigate('master')}
              className="arcane-btn-secondary inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold"
            >
              <Crown className="h-4 w-4 text-amber-400" />
              Mapa Tático
            </button>
          )}
        </div>
      </section>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('campaigns')}
          className="relic-card rounded-2xl p-5 text-left group"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-widest text-zinc-400 group-hover:text-amber-300 transition">
              Campanhas
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-amber-400/30 bg-amber-500/10 text-amber-400">
              <Swords className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 font-display text-3xl font-bold text-zinc-100">
            {campaigns.length}
          </p>
          <p className="mt-1 text-[11px] text-zinc-500">Mesas disponíveis</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('characters')}
          className="relic-card rounded-2xl p-5 text-left group"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-widest text-zinc-400 group-hover:text-amber-300 transition">
              Personagens
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-amber-400/30 bg-amber-500/10 text-amber-400">
              <Shield className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 font-display text-3xl font-bold text-zinc-100">
            {loading ? '...' : characters.length}
          </p>
          <p className="mt-1 text-[11px] text-zinc-500">Fichas na mesa ativa</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('dice')}
          className="relic-card rounded-2xl p-5 text-left group"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-widest text-zinc-400 group-hover:text-amber-300 transition">
              Rolagens
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-amber-400/30 bg-amber-500/10 text-amber-400">
              <Dices className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 font-display text-3xl font-bold text-zinc-100">
            {loading ? '...' : rolls.length}
          </p>
          <p className="mt-1 text-[11px] text-zinc-500">Registros da campanha</p>
        </button>
      </div>

      <div className="flex flex-wrap gap-2.5">
        <button
          type="button"
          onClick={() => onNavigate('characters')}
          className="arcane-btn-secondary inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold"
        >
          <Shield className="h-4 w-4 text-amber-400" />
          Ver Personagens
        </button>
        <button
          type="button"
          onClick={() => onNavigate('dice')}
          className="arcane-btn-secondary inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold"
        >
          <Dices className="h-4 w-4 text-amber-400" />
          Abrir Rolador
        </button>
        <button
          type="button"
          onClick={() => onNavigate('journal')}
          className="arcane-btn-secondary inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold"
        >
          <NotebookPen className="h-4 w-4 text-amber-400" />
          Diário da Mesa
        </button>
        <button
          type="button"
          onClick={() => onNavigate('wiki')}
          className="arcane-btn-secondary inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold"
        >
          <BookOpen className="h-4 w-4 text-amber-400" />
          Wiki &amp; Bestiário
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="grimoire-panel rounded-2xl p-5 space-y-3.5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold tracking-wide text-zinc-100 flex items-center gap-2">
              <Dices className="h-4 w-4 text-amber-400" />
              Últimas rolagens
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('dice')}
              className="text-[11px] font-semibold text-amber-400 hover:text-amber-300"
            >
              Ver todas
            </button>
          </div>
          <div className="relic-divider" />
          {loading ? (
            <p className="text-sm text-zinc-400">Carregando...</p>
          ) : rolls.length === 0 ? (
            <p className="text-sm text-zinc-400">Nenhuma rolagem feita ainda.</p>
          ) : (
            <div className="space-y-2">
              {rolls.slice(0, 5).map((roll) => (
                <div
                  key={roll.id}
                  className="flex items-center justify-between rounded-xl border border-zinc-700/40 bg-zinc-950/70 px-4 py-2.5 text-sm hover:border-amber-500/35 transition"
                >
                  <span className="font-mono text-xs font-semibold text-amber-300">
                    {roll.expressao}
                  </span>
                  <span className="rounded-lg border border-amber-400/25 bg-amber-500/10 px-2.5 py-0.5 font-display text-sm font-bold text-zinc-100">
                    {roll.resultado_total}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="grimoire-panel rounded-2xl p-5 space-y-3.5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold tracking-wide text-zinc-100 flex items-center gap-2">
              <Shield className="h-4 w-4 text-amber-400" />
              Personagens e Campanhas
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('characters')}
              className="text-[11px] font-semibold text-amber-400 hover:text-amber-300"
            >
              Abrir fichas
            </button>
          </div>
          <div className="relic-divider" />
          {loading ? (
            <p className="text-sm text-zinc-400">Carregando...</p>
          ) : characters.length === 0 && campaigns.length === 0 ? (
            <p className="text-sm text-zinc-400">Nenhum personagem ou campanha cadastrada.</p>
          ) : (
            <div className="space-y-2 text-sm">
              {characters.slice(0, 3).map((ch) => (
                <div
                  key={ch.id}
                  className="flex items-center justify-between rounded-xl border border-zinc-700/40 bg-zinc-950/70 px-4 py-2.5"
                >
                  <span className="font-semibold text-zinc-100">{ch.nome}</span>
                  <span className="rounded-md border border-zinc-700/60 bg-zinc-900/90 px-2 py-0.5 text-[11px] text-zinc-300">
                    Nv. {ch.nivel} · {ch.classe}
                  </span>
                </div>
              ))}
              {campaigns.slice(0, 2).map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between rounded-xl border border-amber-500/20 bg-zinc-950/70 px-4 py-2.5"
                >
                  <span className="font-semibold text-amber-300">{c.nome}</span>
                  <span className="rounded-md border border-amber-400/30 bg-amber-500/10 px-2 py-0.5 text-[11px] text-amber-200">
                    5e ({c.versao_regra})
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
