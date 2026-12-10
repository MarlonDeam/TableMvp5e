import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Crown,
  Moon,
  Radio,
  RefreshCw,
  Save,
  Search,
  Shield,
  Sparkles,
  Users,
} from 'lucide-react';
import { CharacterSheetTabs } from '../components/CharacterSheetTabs';
import { useTable } from '../context/useTable';
import { apiFetch } from '../lib/api';
import type { Character, RollBannerData, RollMode, SheetDraft } from '../types/character';
import { mergeRealtimeCharacterRow } from '../utils/characterRealtime';
import {
  applyClassPresetToDraft,
  characterToDraft,
  draftToBody,
} from '../utils/characterSheet';
import { playDiceRollSound } from '../utils/diceSound';
import { extractRollInfo, type RollEntry } from '../utils/rollHelpers';

function getHpColor(pvAtual: number, pvMax: number): { pct: number; cls: string } {
  const safeMax = Math.max(1, pvMax);
  const pct = Math.max(0, Math.min(100, Math.round((pvAtual / safeMax) * 100)));
  if (pct > 50) return { pct, cls: 'bg-emerald-500' };
  if (pct >= 25) return { pct, cls: 'bg-amber-400' };
  return { pct, cls: 'bg-red-500' };
}

function summarizeSpellSlots(slots?: Character['espacos_magia']): string | null {
  if (!slots) return null;
  const parts: string[] = [];
  for (let lvl = 1; lvl <= 9; lvl++) {
    const entry = slots[String(lvl)];
    if (entry && entry.max > 0) {
      parts.push(`${lvl}º:${Math.max(0, entry.max - entry.used)}/${entry.max}`);
    }
  }
  return parts.length > 0 ? parts.join(' · ') : null;
}

export function MasterPartyPanel() {
  const { campaigns, activeCampaignId, activeCampaign, actorId, supabase, realtimeStatus } =
    useTable();

  const [characters, setCharacters] = useState<Character[]>([]);
  const [selectedCharId, setSelectedCharId] = useState<string>('');
  const [liveDraft, setLiveDraft] = useState<SheetDraft | null>(null);
  const [sheetTab, setSheetTab] = useState<'ficha' | 'bio' | 'magias'>('ficha');
  const [rollMode, setRollMode] = useState<RollMode>('normal');
  const [search, setSearch] = useState('');

  const [loading, setLoading] = useState(true);
  const [savingLive, setSavingLive] = useState(false);
  const [resting, setResting] = useState(false);
  const [groupResting, setGroupResting] = useState(false);
  const [rollingAction, setRollingAction] = useState(false);
  const [liveStatus, setLiveStatus] = useState<string | null>(null);
  const [realtimeNotice, setRealtimeNotice] = useState<string | null>(null);
  const [lastRoll, setLastRoll] = useState<RollBannerData | null>(null);
  const [rollAnimKey, setRollAnimKey] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const selectedCharIdRef = useRef<string>('');
  const saveTimerRef = useRef<number | null>(null);
  const isLocallyEditingRef = useRef<boolean>(false);

  useEffect(() => {
    selectedCharIdRef.current = selectedCharId;
  }, [selectedCharId]);

  const clearDebounce = useCallback(() => {
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
  }, []);

  useEffect(() => () => clearDebounce(), [clearDebounce]);

  const fetchCampaignCharacters = useCallback(async (campId: string) => {
    const path = campId
      ? `/characters?campaignId=${encodeURIComponent(campId)}`
      : '/characters';
    return apiFetch<Character[]>(path);
  }, []);

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const data = await fetchCampaignCharacters(activeCampaignId);
        if (!active) return;

        setCharacters(data);
        const keep = data.find((c) => c.id === selectedCharIdRef.current);
        const next = keep ?? data[0] ?? null;
        setSelectedCharId(next ? next.id : '');
        setLiveDraft(next ? characterToDraft(next) : null);
        setError(null);
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Erro ao carregar fichas da campanha');
      } finally {
        if (active) setLoading(false);
      }
    }

    void load();
    return () => {
      active = false;
    };
  }, [activeCampaignId, fetchCampaignCharacters]);

  useEffect(() => {
    if (!supabase || !activeCampaignId) return;

    const channel = supabase
      .channel(`master-party-${activeCampaignId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'personagens',
          filter: `campanha_id=eq.${activeCampaignId}`,
        },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            void fetchCampaignCharacters(activeCampaignId).then((fresh) => {
              setCharacters(fresh);
              setRealtimeNotice('Novo personagem entrou na campanha');
            });
            return;
          }

          if (payload.eventType === 'DELETE') {
            const deletedId = (payload.old as { id?: string })?.id;
            if (!deletedId) return;
            setCharacters((prev) => {
              const remaining = prev.filter((c) => c.id !== deletedId);
              if (selectedCharIdRef.current === deletedId) {
                const fallback = remaining[0] ?? null;
                setSelectedCharId(fallback ? fallback.id : '');
                setLiveDraft(fallback ? characterToDraft(fallback) : null);
              }
              return remaining;
            });
            setRealtimeNotice('Personagem removido em tempo real');
            return;
          }

          if (payload.eventType === 'UPDATE') {
            const incoming = payload.new as Partial<Character> & { id: string; nome?: string };
            setCharacters((prev) =>
              prev.map((ch) =>
                ch.id === incoming.id ? mergeRealtimeCharacterRow(ch, incoming) : ch
              )
            );

            if (incoming.id === selectedCharIdRef.current && !isLocallyEditingRef.current) {
              setCharacters((currentList) => {
                const updatedChar = currentList.find((c) => c.id === incoming.id);
                if (updatedChar) {
                  setLiveDraft(characterToDraft(updatedChar));
                }
                return currentList;
              });
            }
            setRealtimeNotice(`Ficha "${incoming.nome ?? 'Personagem'}" atualizada ao vivo`);
          }
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [supabase, activeCampaignId, fetchCampaignCharacters]);

  useEffect(() => {
    if (!realtimeNotice) return;
    const t = window.setTimeout(() => setRealtimeNotice(null), 4000);
    return () => window.clearTimeout(t);
  }, [realtimeNotice]);

  const persistDraft = useCallback(
    async (targetDraft: SheetDraft, charId: string) => {
      clearDebounce();
      if (
        !charId ||
        !targetDraft.nome.trim() ||
        !targetDraft.racaEspecie.trim() ||
        !targetDraft.classe.trim()
      ) {
        isLocallyEditingRef.current = false;
        return;
      }

      try {
        setSavingLive(true);
        setError(null);
        const safeMax = Math.max(1, targetDraft.pvMax);
        const safeAtual = Math.max(0, Math.min(targetDraft.pvAtual, safeMax));
        const normalized = { ...targetDraft, pvMax: safeMax, pvAtual: safeAtual };

        const updated = await apiFetch<Character>(`/characters/${charId}`, {
          method: 'PATCH',
          body: JSON.stringify(draftToBody(normalized, actorId)),
        });

        setCharacters((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
        setLiveStatus('Alteração salva pelo Mestre');
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Erro ao salvar ficha');
      } finally {
        isLocallyEditingRef.current = false;
        setSavingLive(false);
      }
    },
    [actorId, clearDebounce]
  );

  const scheduleDebouncedSave = useCallback(
    (nextDraft: SheetDraft, charId: string) => {
      if (!charId) return;
      isLocallyEditingRef.current = true;
      clearDebounce();
      saveTimerRef.current = window.setTimeout(() => {
        void persistDraft(nextDraft, charId);
      }, 650);
    },
    [clearDebounce, persistDraft]
  );

  async function handleQuickPatch(char: Character, patch: Record<string, unknown>, label: string) {
    try {
      setError(null);
      const updated = await apiFetch<Character>(`/characters/${char.id}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
      setCharacters((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
      if (selectedCharId === updated.id && !isLocallyEditingRef.current) {
        setLiveDraft(characterToDraft(updated));
      }
      setLiveStatus(label);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao atualizar ficha');
    }
  }

  async function handleRest(type: 'short' | 'long') {
    if (!selectedCharId || !liveDraft) return;
    clearDebounce();
    try {
      setResting(true);
      setError(null);
      let hitDiceHealed = 0;
      if (type === 'short') {
        const match = liveDraft.dadosVida.toLowerCase().match(/d(\d+)/);
        const dieFaces = match ? Math.max(4, Number(match[1])) : 8;
        const conMod = Math.floor((liveDraft.scores.constituicao - 10) / 2);
        hitDiceHealed = Math.max(1, Math.floor(Math.random() * dieFaces) + 1 + conMod);
      }

      const updated = await apiFetch<Character>(`/characters/${selectedCharId}/rest`, {
        method: 'POST',
        body: JSON.stringify({ type, hitDiceHealed }),
      });

      setCharacters((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
      setLiveDraft(characterToDraft(updated));
      setLiveStatus(
        type === 'short'
          ? `Descanso curto aplicado (+${hitDiceHealed} PV)`
          : 'Descanso longo aplicado'
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao aplicar descanso');
    } finally {
      setResting(false);
    }
  }

  async function handleGroupLongRest() {
    if (characters.length === 0) return;
    try {
      setGroupResting(true);
      setError(null);
      const updatedList = await Promise.all(
        characters.map((ch) =>
          apiFetch<Character>(`/characters/${ch.id}/rest`, {
            method: 'POST',
            body: JSON.stringify({ type: 'long' }),
          })
        )
      );
      setCharacters(updatedList);
      const current = updatedList.find((c) => c.id === selectedCharId);
      if (current) setLiveDraft(characterToDraft(current));
      setLiveStatus('Descanso longo aplicado em todo o grupo!');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro no descanso do grupo');
    } finally {
      setGroupResting(false);
    }
  }

  async function handleRollForChar(label: string, expr: string, modExtra = 0) {
    if (!activeCampaignId || !expr.trim()) return;
    try {
      setRollingAction(true);
      setError(null);
      const isD20Expr = expr.trim().toLowerCase() === '1d20';
      const created = await apiFetch<RollEntry>('/rolls', {
        method: 'POST',
        body: JSON.stringify({
          campanha_id: activeCampaignId,
          personagem_id: selectedCharId || null,
          autor_id: actorId,
          expressao: expr.trim(),
          modificador_extra: modExtra,
          vantagem: isD20Expr ? rollMode : 'normal',
        }),
      });
      const parsed = extractRollInfo(created);
      playDiceRollSound({ isCritSuccess: parsed.isCritSuccess });
      setRollAnimKey((k) => k + 1);
      setLastRoll({
        label,
        expressao: created.expressao,
        natural: parsed.natural,
        total: created.resultado_total,
        values: parsed.values,
        mode: parsed.mode,
        isCritSuccess: parsed.isCritSuccess,
        isCritFail: parsed.isCritFail,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao rolar dado');
    } finally {
      setRollingAction(false);
    }
  }

  async function handleManualRefresh() {
    setLoading(true);
    setError(null);
    try {
      const fresh = await fetchCampaignCharacters(activeCampaignId);
      setCharacters(fresh);
      const match = fresh.find((c) => c.id === selectedCharId) ?? fresh[0] ?? null;
      setSelectedCharId(match ? match.id : '');
      setLiveDraft(match ? characterToDraft(match) : null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao atualizar fichas');
    } finally {
      setLoading(false);
    }
  }

  const filteredCharacters = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return characters;
    return characters.filter(
      (c) =>
        c.nome.toLowerCase().includes(q) ||
        (c.nome_jogador ?? '').toLowerCase().includes(q) ||
        c.classe.toLowerCase().includes(q) ||
        c.raca_especie.toLowerCase().includes(q)
    );
  }, [characters, search]);

  return (
    <div className="w-full max-w-6xl space-y-6">
      <section className="grimoire-panel rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-400/45 bg-amber-500/10 text-amber-400">
            <Users className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-zinc-100">
                Fichas da Mesa — {activeCampaign?.nome ?? 'Todas as campanhas'}
              </h2>
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                  realtimeStatus === 'connected'
                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                    : 'border-zinc-700/60 bg-zinc-900/70 text-zinc-400'
                }`}
              >
                <Radio className="h-3 w-3" />
                {realtimeStatus === 'connected' ? 'Tempo Real Ativo' : 'Sincronização Manual'}
              </span>
            </div>
            <p className="text-xs text-zinc-400">
              Inspecione e altere qualquer ficha da campanha em tempo real sem abrir o grid tático.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {characters.length > 0 && (
            <button
              type="button"
              disabled={groupResting}
              onClick={() => {
                void handleGroupLongRest();
              }}
              className="arcane-btn-secondary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold disabled:opacity-50"
            >
              <Moon className="h-3.5 w-3.5 text-amber-400" />
              {groupResting ? 'Aplicando...' : 'Descanso Longo (Grupo)'}
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              void handleManualRefresh();
            }}
            className="arcane-btn-secondary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold"
          >
            <RefreshCw className="h-3.5 w-3.5 text-amber-400" />
            Atualizar
          </button>
        </div>
      </section>

      {realtimeNotice && (
        <div className="rounded-xl border border-emerald-500/45 bg-emerald-950/45 px-4 py-2.5 text-xs font-semibold text-emerald-200 flex items-center gap-2">
          <Sparkles className="h-3.5 w-3.5 text-emerald-400" />
          {realtimeNotice}
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-red-500/45 bg-red-950/50 px-4 py-3 text-sm text-red-200">
          {error}
        </div>
      )}

      {loading ? (
        <p className="text-sm text-zinc-400">Carregando personagens da campanha...</p>
      ) : characters.length === 0 ? (
        <div className="grimoire-panel rounded-2xl p-8 text-center text-sm text-zinc-400">
          Nenhum personagem encontrado na campanha ativa.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Coluna Esquerda: Lista resumida de todos os personagens da campanha */}
          <div className="lg:col-span-4 space-y-3">
            <div className="relative">
              <Search className="h-4 w-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar personagem ou jogador..."
                className="w-full rounded-xl border border-zinc-700/60 bg-zinc-950/75 pl-9 pr-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-amber-400 focus:outline-none"
              />
            </div>

            <div className="space-y-3 max-h-[75vh] overflow-y-auto pr-1">
              {filteredCharacters.map((ch) => {
                const hp = getHpColor(ch.pv_atual, ch.pv_max);
                const selected = ch.id === selectedCharId;
                const slotsSummary = summarizeSpellSlots(ch.espacos_magia);
                const conditions = ch.condicoes ?? [];
                const exhaustion = ch.exaustao ?? 0;

                return (
                  <div
                    key={ch.id}
                    onClick={() => {
                      clearDebounce();
                      isLocallyEditingRef.current = false;
                      setSelectedCharId(ch.id);
                      setLiveDraft(characterToDraft(ch));
                      setLiveStatus(null);
                    }}
                    className={`relic-card cursor-pointer rounded-2xl p-4 space-y-3 ${
                      selected
                        ? 'border-amber-400/75 shadow-[0_0_24px_rgba(245,158,11,0.16)]'
                        : ''
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-amber-400/35 bg-amber-500/10 text-amber-400">
                          <Shield className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <h3 className="font-bold text-sm text-zinc-100 truncate">{ch.nome}</h3>
                          <p className="text-[11px] text-zinc-400 truncate">
                            Nv. {ch.nivel} · {ch.classe}
                            {ch.nome_jogador ? ` (${ch.nome_jogador})` : ''}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0 text-[11px]">
                        <span className="rounded-lg border border-zinc-700/60 bg-zinc-950/80 px-2 py-0.5 font-semibold text-zinc-200">
                          CA {ch.ca}
                        </span>
                        <span
                          title="Sabedoria Passiva"
                          className="rounded-lg border border-amber-400/30 bg-amber-500/10 px-2 py-0.5 font-semibold text-amber-300"
                        >
                          PP {ch.sabedoria_passiva}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-zinc-400">PV</span>
                        <strong className="text-zinc-100">
                          {ch.pv_atual}/{ch.pv_max}
                          {ch.pv_temporarios > 0 ? ` (+${ch.pv_temporarios} temp)` : ''}
                        </strong>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-900">
                        <div
                          className={`h-full transition-all duration-300 ${hp.cls}`}
                          style={{ width: `${hp.pct}%` }}
                        />
                      </div>
                    </div>

                    <div
                      className="flex items-center justify-between gap-2"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="grid grid-cols-4 gap-1 flex-1 text-[10px]">
                        {[-5, -1, 1, 5].map((delta) => (
                          <button
                            key={delta}
                            type="button"
                            onClick={() => {
                              const nextPv = Math.max(0, Math.min(ch.pv_max, ch.pv_atual + delta));
                              if (nextPv !== ch.pv_atual) {
                                void handleQuickPatch(ch, { pv_atual: nextPv }, `PV de ${ch.nome}: ${nextPv}/${ch.pv_max}`);
                              }
                            }}
                            className="rounded-lg border border-zinc-700/60 bg-zinc-950/80 py-1 font-semibold text-zinc-200 hover:border-amber-400"
                          >
                            {delta > 0 ? `+${delta}` : delta}
                          </button>
                        ))}
                      </div>

                      <div className="flex items-center gap-1 rounded-lg border border-zinc-700/60 bg-zinc-950/80 px-1.5 py-0.5 text-[10px]">
                        <span className="text-zinc-400">Insp:</span>
                        <button
                          type="button"
                          onClick={() => {
                            const next = Math.max(0, (ch.inspiracao ?? 0) - 1);
                            void handleQuickPatch(ch, { inspiracao: next }, `Inspiração de ${ch.nome}: ${next}`);
                          }}
                          className="px-1 text-zinc-300 hover:text-amber-300"
                        >
                          -
                        </button>
                        <strong className="text-amber-300">{ch.inspiracao}</strong>
                        <button
                          type="button"
                          onClick={() => {
                            const next = (ch.inspiracao ?? 0) + 1;
                            void handleQuickPatch(ch, { inspiracao: next }, `Inspiração de ${ch.nome}: ${next}`);
                          }}
                          className="px-1 text-zinc-300 hover:text-amber-300"
                        >
                          +
                        </button>
                      </div>
                    </div>

                    {(conditions.length > 0 || exhaustion > 0 || slotsSummary) && (
                      <div className="space-y-1.5 pt-1 border-t border-zinc-800/70">
                        {slotsSummary && (
                          <p className="text-[10px] font-mono text-amber-300/90">
                            Slots: {slotsSummary}
                          </p>
                        )}
                        {(conditions.length > 0 || exhaustion > 0) && (
                          <div className="flex flex-wrap gap-1">
                            {exhaustion > 0 && (
                              <span className="rounded border border-orange-500/45 bg-orange-500/15 px-1.5 py-0.5 text-[10px] font-bold text-orange-200">
                                Exaustão {exhaustion}
                              </span>
                            )}
                            {conditions.map((cond) => (
                              <span
                                key={cond}
                                className="rounded border border-red-500/40 bg-red-500/15 px-1.5 py-0.5 text-[10px] text-red-200"
                              >
                                {cond}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Coluna Direita: Ficha completa editável ao vivo pelo Mestre */}
          <div className="lg:col-span-8 grimoire-panel rounded-2xl p-5 sm:p-6 space-y-4">
            {!liveDraft || !selectedCharId ? (
              <p className="text-sm text-zinc-400">
                Selecione um personagem ao lado para visualizar e editar a ficha completa.
              </p>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-300">
                    <Crown className="h-4 w-4" />
                    <span>Editando Ficha: {liveDraft.nome}</span>
                  </div>
                  <button
                    type="button"
                    disabled={savingLive}
                    onClick={() => {
                      void persistDraft(liveDraft, selectedCharId);
                    }}
                    className="arcane-btn-primary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold disabled:opacity-50"
                  >
                    <Save className="h-3.5 w-3.5" />
                    {savingLive ? 'Salvando...' : 'Salvar Ficha'}
                  </button>
                </div>

                <CharacterSheetTabs
                  current={liveDraft}
                  campaigns={campaigns}
                  sheetTab={sheetTab}
                  onChangeTab={setSheetTab}
                  updateFn={(updater) => {
                    setLiveStatus(null);
                    setLiveDraft((prev) => {
                      if (!prev) return prev;
                      const next = updater(prev);
                      scheduleDebouncedSave(next, selectedCharId);
                      return next;
                    });
                  }}
                  onInstantBlurSave={(next) => {
                    void persistDraft(next, selectedCharId);
                  }}
                  onApplyClassPreset={() => {
                    const next = applyClassPresetToDraft(liveDraft, liveDraft.classe.trim());
                    setLiveDraft(next);
                    void persistDraft(next, selectedCharId);
                  }}
                  onRest={(type) => {
                    void handleRest(type);
                  }}
                  resting={resting}
                  rollMode={rollMode}
                  onChangeRollMode={setRollMode}
                  onRoll={(label, expr, mod) => {
                    void handleRollForChar(label, expr, mod ?? 0);
                  }}
                  rollingAction={rollingAction}
                  savingLive={savingLive}
                  liveStatus={liveStatus}
                  showLiveStatus={true}
                  lastRoll={lastRoll}
                  rollAnimKey={rollAnimKey}
                />
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
