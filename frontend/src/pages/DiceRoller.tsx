import { useEffect, useState, type FormEvent } from 'react';
import { Dices, Flame, ScrollText, Trash2 } from 'lucide-react';
import { Dice3D } from '../components/Dice3D';
import { useTable } from '../context/useTable';
import { apiFetch } from '../lib/api';
import type { RollMode } from '../types/character';
import { playDiceRollSound } from '../utils/diceSound';
import { extractRollInfo, type RollEntry } from '../utils/rollHelpers';

interface CharacterOption {
  id: string;
  campanha_id: string;
  nome: string;
}

const QUICK_DICES = ['1d4', '1d6', '1d8', '1d10', '1d12', '1d20', '1d100'];

export function DiceRoller() {
  const { campaigns, activeCampaignId, setActiveCampaignId, actorId, supabase } = useTable();
  const [characters, setCharacters] = useState<CharacterOption[]>([]);
  const [rolls, setRolls] = useState<RollEntry[]>([]);

  const [personagemId, setPersonagemId] = useState('');
  const [expressao, setExpressao] = useState('1d20');
  const [modExtra, setModExtra] = useState(0);
  const [rollMode, setRollMode] = useState<RollMode>('normal');

  const [rollAnimKey, setRollAnimKey] = useState(0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [clearingHistory, setClearingHistory] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function fetchData() {
      try {
        const rollsPath = activeCampaignId
          ? `/rolls?campaignId=${encodeURIComponent(activeCampaignId)}`
          : '/rolls';
        const charsPath = activeCampaignId
          ? `/characters?campaignId=${encodeURIComponent(activeCampaignId)}`
          : '/characters';

        const [charData, rollsData] = await Promise.all([
          apiFetch<CharacterOption[]>(charsPath),
          apiFetch<RollEntry[]>(rollsPath),
        ]);

        if (!active) return;
        setCharacters(charData);
        setRolls(rollsData);
        setError(null);
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Erro desconhecido');
      } finally {
        if (active) setLoading(false);
      }
    }

    void fetchData();
    return () => {
      active = false;
    };
  }, [activeCampaignId]);

  useEffect(() => {
    if (!supabase || !activeCampaignId) return;

    const channel = supabase
      .channel(`dice-page-${activeCampaignId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'rolagens',
          filter: `campanha_id=eq.${activeCampaignId}`,
        },
        (payload) => {
          const incoming = payload.new as RollEntry;
          setRolls((prev) => (prev.some((r) => r.id === incoming.id) ? prev : [incoming, ...prev]));
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [supabase, activeCampaignId]);

  async function executeRoll(exprValue: string, modValue: number) {
    if (!activeCampaignId || !exprValue.trim()) return;
    try {
      setSubmitting(true);
      setError(null);
      const created = await apiFetch<RollEntry>('/rolls', {
        method: 'POST',
        body: JSON.stringify({
          campanha_id: activeCampaignId,
          personagem_id: personagemId || null,
          autor_id: actorId,
          expressao: exprValue.trim(),
          modificador_extra: modValue,
          vantagem: rollMode,
        }),
      });

      const parsed = extractRollInfo(created);
      playDiceRollSound({ isCritSuccess: parsed.isCritSuccess });
      setRollAnimKey((k) => k + 1);
      setRolls((prev) => (prev.some((r) => r.id === created.id) ? prev : [created, ...prev]));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao rolar dados');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    await executeRoll(expressao, modExtra);
  }

  async function handleDeleteRoll(id: string) {
    try {
      setError(null);
      await apiFetch<void>(`/rolls/${id}`, { method: 'DELETE' });
      setRolls((prev) => prev.filter((r) => r.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao apagar rolagem');
    }
  }

  async function handleClearHistory() {
    if (rolls.length === 0) return;
    try {
      setClearingHistory(true);
      setError(null);
      const bulkPath = activeCampaignId
        ? `/rolls?campaignId=${encodeURIComponent(activeCampaignId)}`
        : '/rolls';
      await apiFetch<void>(bulkPath, { method: 'DELETE' });
      setRolls([]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao apagar histórico de rolagens');
    } finally {
      setClearingHistory(false);
    }
  }

  const latestRoll = rolls[0] ?? null;
  const latestInfo = latestRoll ? extractRollInfo(latestRoll) : null;

  const inputCls =
    'w-full rounded-xl border border-zinc-700/60 bg-zinc-950/75 px-3 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-amber-400 focus:outline-none transition';
  const labelCls = 'block text-xs font-medium tracking-wide text-zinc-300 mb-1.5';

  return (
    <div className="w-full max-w-4xl space-y-6">
      <form onSubmit={handleSubmit} className="grimoire-panel rounded-2xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-amber-400/40 bg-amber-500/10 text-amber-400">
              <Flame className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2 className="text-base font-bold tracking-wide text-zinc-100">
                Mesa &amp; Grimório de Dados
              </h2>
              <p className="text-xs text-zinc-400">
                Suporta vantagem/desvantagem e expressões compostas (ex.: 1d20+1d4+3).
              </p>
            </div>
          </div>

          <div className="inline-flex rounded-xl border border-zinc-700/60 bg-zinc-950/75 p-0.5 text-xs">
            {(
              [
                ['desvantagem', 'Desvantagem'],
                ['normal', 'Normal'],
                ['vantagem', 'Vantagem'],
              ] as const
            ).map(([m, lbl]) => (
              <button
                key={m}
                type="button"
                onClick={() => setRollMode(m)}
                className={`rounded-lg px-2.5 py-1 font-semibold transition ${
                  rollMode === m
                    ? m === 'vantagem'
                      ? 'bg-emerald-600/80 text-zinc-50'
                      : m === 'desvantagem'
                        ? 'bg-red-600/80 text-zinc-50'
                        : 'bg-amber-600/85 text-zinc-50'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>

        <div className="relic-divider" />

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3.5">
          <div>
            <label className={labelCls}>Campanha</label>
            <select
              value={activeCampaignId}
              onChange={(e) => {
                setPersonagemId('');
                setActiveCampaignId(e.target.value);
              }}
              className={inputCls}
            >
              {campaigns.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nome}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className={labelCls}>Personagem (opcional)</label>
            <select
              value={personagemId}
              onChange={(e) => setPersonagemId(e.target.value)}
              className={inputCls}
            >
              <option value="">Sem personagem</option>
              {characters.map((ch) => (
                <option key={ch.id} value={ch.id}>
                  {ch.nome}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className={labelCls}>Expressão</label>
            <input
              type="text"
              value={expressao}
              onChange={(e) => setExpressao(e.target.value)}
              placeholder="1d20+1d4+3..."
              className={`${inputCls} font-mono`}
            />
          </div>

          <div>
            <label className={labelCls}>Modificador Extra</label>
            <input
              type="number"
              value={modExtra}
              onChange={(e) => setModExtra(Number(e.target.value) || 0)}
              className={inputCls}
            />
          </div>
        </div>

        <div className="relic-divider" />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {QUICK_DICES.map((d) => (
              <button
                key={d}
                type="button"
                disabled={submitting || !activeCampaignId}
                onClick={() => {
                  setExpressao(d);
                  void executeRoll(d, modExtra);
                }}
                className="arcane-btn-secondary rounded-xl px-3 py-1.5 font-mono text-xs font-bold disabled:opacity-50"
              >
                {d}
              </button>
            ))}
          </div>

          <button
            type="submit"
            disabled={submitting || !activeCampaignId}
            className="arcane-btn-primary inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold disabled:opacity-50"
          >
            <Dices className="h-4 w-4" />
            {submitting ? 'Rolando...' : 'Rolar Dado'}
          </button>
        </div>
      </form>

      {latestRoll && latestInfo && (
        <div
          className={`flex items-center justify-between gap-4 rounded-2xl border px-6 py-4 backdrop-blur-md shadow-xl ${
            latestInfo.isCritFail
              ? 'border-red-500/60 bg-red-950/50 shadow-[0_0_28px_rgba(239,68,68,0.2)]'
              : latestInfo.isCritSuccess
                ? 'border-emerald-500/60 bg-emerald-950/50 shadow-[0_0_28px_rgba(16,185,129,0.2)]'
                : 'border-amber-500/35 bg-zinc-950/80 shadow-[0_0_26px_rgba(245,158,11,0.12)]'
          }`}
        >
          <div className="flex items-center gap-4">
            <Dice3D
              naturalValue={latestInfo.natural}
              rollingKey={rollAnimKey}
              isCritFail={latestInfo.isCritFail}
              isCritSuccess={latestInfo.isCritSuccess}
            />
            <div className="space-y-0.5">
              <div className="text-sm font-bold text-zinc-100">
                <span className="font-mono text-amber-300">{latestRoll.expressao}</span>
                {latestInfo.isCritFail && (
                  <span className="ml-2.5 rounded-full border border-red-400/40 bg-red-500/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-red-300">
                    Falha Crítica
                  </span>
                )}
                {latestInfo.isCritSuccess && (
                  <span className="ml-2.5 rounded-full border border-emerald-400/40 bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                    Acerto Crítico
                  </span>
                )}
              </div>
              <div className="text-xs text-zinc-300">
                Natural: <strong>{latestInfo.natural}</strong>
                {latestInfo.values.length > 0 && (
                  <span className="ml-2 text-zinc-400">
                    [{latestInfo.values.join(', ')}]
                  </span>
                )}
                {latestInfo.modifier !== 0 && (
                  <span className="ml-2 text-zinc-400">
                    (mod {latestInfo.modifier >= 0 ? `+${latestInfo.modifier}` : latestInfo.modifier})
                  </span>
                )}
              </div>
            </div>
          </div>

          <span
            className={`font-display text-4xl font-extrabold ${
              latestInfo.isCritFail
                ? 'text-red-400'
                : latestInfo.isCritSuccess
                  ? 'text-emerald-400'
                  : 'text-amber-400'
            }`}
          >
            {latestRoll.resultado_total}
          </span>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-red-500/45 bg-red-950/50 px-4 py-3 text-sm text-red-200">
          {error}
        </div>
      )}

      <div className="grimoire-panel rounded-2xl p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-zinc-200">
            <ScrollText className="h-4 w-4 text-amber-400" />
            <span>Crônica de Rolagens ({rolls.length})</span>
          </div>

          {rolls.length > 0 && (
            <button
              type="button"
              disabled={clearingHistory}
              onClick={handleClearHistory}
              className="inline-flex items-center gap-1.5 rounded-xl border border-red-500/40 bg-red-950/40 px-3 py-1.5 text-xs font-semibold text-red-300 hover:border-red-400 hover:text-red-200 disabled:opacity-50 transition"
            >
              <Trash2 className="h-3.5 w-3.5" />
              {clearingHistory ? 'Apagando...' : 'Apagar Histórico'}
            </button>
          )}
        </div>

        <div className="relic-divider" />

        {loading ? (
          <p className="text-sm text-zinc-400">Carregando histórico...</p>
        ) : rolls.length === 0 ? (
          <p className="py-4 text-center text-sm text-zinc-400">
            Nenhuma rolagem registrada na crônica ainda.
          </p>
        ) : (
          <div className="space-y-2">
            {rolls.map((r) => {
              const info = extractRollInfo(r);
              return (
                <div
                  key={r.id}
                  className={`flex items-center justify-between rounded-xl border px-4 py-2.5 text-xs transition ${
                    info.isCritFail
                      ? 'border-red-500/50 bg-red-950/35'
                      : info.isCritSuccess
                        ? 'border-emerald-500/50 bg-emerald-950/35'
                        : 'border-zinc-700/45 bg-zinc-950/70 hover:border-amber-500/30'
                  }`}
                >
                  <div>
                    <strong className="font-mono text-zinc-100">{r.expressao}</strong>
                    <span className="ml-2 text-zinc-400">
                      (
                      {info.values.length > 1 ? (
                        <>
                          Dados: <strong className="text-zinc-200">[{info.values.join(', ')}]</strong>
                        </>
                      ) : (
                        <>
                          Natural: <strong className="text-zinc-200">{info.natural}</strong>
                        </>
                      )}
                      {info.modifier !== 0
                        ? `, mod ${info.modifier >= 0 ? `+${info.modifier}` : info.modifier}`
                        : ''}
                      )
                    </span>
                    {info.isCritFail && (
                      <span className="ml-2 font-bold text-red-400">· FALHA CRÍTICA</span>
                    )}
                    {info.isCritSuccess && (
                      <span className="ml-2 font-bold text-emerald-400">· ACERTO CRÍTICO</span>
                    )}
                  </div>

                  <div className="flex items-center gap-3">
                    <span
                      className={`font-display text-lg font-extrabold ${
                        info.isCritFail
                          ? 'text-red-400'
                          : info.isCritSuccess
                            ? 'text-emerald-400'
                            : 'text-amber-400'
                      }`}
                    >
                      {r.resultado_total}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDeleteRoll(r.id)}
                      className="rounded-lg p-1 text-zinc-500 hover:bg-red-950/50 hover:text-red-400 transition"
                      title="Apagar rolagem"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
