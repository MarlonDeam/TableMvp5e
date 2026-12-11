import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { Pencil, Plus, Save, Shield, Trash2 } from 'lucide-react';
import { CharacterSheetTabs } from '../components/CharacterSheetTabs';
import { useTable } from '../context/useTable';
import { apiFetch } from '../lib/api';
import {
  ABILITIES,
  type Character,
  type RollBannerData,
  type RollMode,
  type SheetDraft,
} from '../types/character';
import { mergeRealtimeCharacterRow } from '../utils/characterRealtime';
import {
  applyClassPresetToDraft,
  characterToDraft,
  createEmptyDraft,
  draftToBody,
  fmtMod,
} from '../utils/characterSheet';
import { playDiceRollSound } from '../utils/diceSound';
import { extractRollInfo, type RollEntry } from '../utils/rollHelpers';

function getHpBarStyle(currentPv: number, maxPv: number): {
  percent: number;
  barClass: string;
} {
  const safeMax = Math.max(1, maxPv);
  const clampedPv = Math.max(0, Math.min(currentPv, safeMax));
  const percent = Math.round((clampedPv / safeMax) * 100);

  if (percent > 50) {
    return { percent, barClass: 'bg-emerald-500' };
  }
  if (percent >= 25) {
    return { percent, barClass: 'bg-amber-400' };
  }
  return { percent, barClass: 'bg-red-500' };
}

function normalizeDraftLimits(d: SheetDraft): SheetDraft {
  const safeMax = Math.max(1, d.pvMax);
  const safeAtual = Math.max(0, Math.min(d.pvAtual, safeMax));
  return {
    ...d,
    pvMax: safeMax,
    pvAtual: safeAtual,
  };
}

export function Characters() {
  const { campaigns, activeCampaignId, actorId, supabase } = useTable();
  const [characters, setCharacters] = useState<Character[]>([]);
  const [mode, setMode] = useState<'create' | 'live'>('create');
  const [sheetTab, setSheetTab] = useState<'ficha' | 'bio' | 'magias'>('ficha');
  const [rollMode, setRollMode] = useState<RollMode>('normal');

  const [draft, setDraft] = useState<SheetDraft>(() => createEmptyDraft(activeCampaignId));
  const [activeCharId, setActiveCharId] = useState<string>('');
  const [liveDraft, setLiveDraft] = useState<SheetDraft | null>(null);
  const [liveStatus, setLiveStatus] = useState<string | null>(null);
  const [lastRoll, setLastRoll] = useState<RollBannerData | null>(null);
  const [rollAnimKey, setRollAnimKey] = useState(0);
  const [rollingAction, setRollingAction] = useState(false);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [savingLive, setSavingLive] = useState(false);
  const [resting, setResting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const saveTimerRef = useRef<number | null>(null);
  const liveDraftRef = useRef<SheetDraft | null>(null);
  const activeCharIdRef = useRef<string>('');

  useEffect(() => {
    liveDraftRef.current = liveDraft;
  }, [liveDraft]);

  useEffect(() => {
    activeCharIdRef.current = activeCharId;
  }, [activeCharId]);

  const clearDebounceTimer = useCallback(() => {
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => clearDebounceTimer();
  }, [clearDebounceTimer]);

  const effectiveCreateCampaignId =
    draft.campanha_id || activeCampaignId || campaigns[0]?.id || '';

  useEffect(() => {
    let active = true;

    async function loadCharacters() {
      try {
        const path = activeCampaignId
          ? `/characters?campaignId=${encodeURIComponent(activeCampaignId)}`
          : '/characters';
        const charData = await apiFetch<Character[]>(path);
        if (!active) return;

        setCharacters(charData);

        if (charData.length > 0) {
          const keepExisting = charData.find((c) => c.id === activeCharIdRef.current);
          const chosen = keepExisting ?? charData[0];
          setActiveCharId(chosen.id);
          setLiveDraft(characterToDraft(chosen));
        } else {
          setActiveCharId('');
          setLiveDraft(null);
        }
        setError(null);
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Erro desconhecido');
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadCharacters();
    return () => {
      active = false;
    };
  }, [activeCampaignId]);

  useEffect(() => {
    if (!supabase || !activeCampaignId) return;

    const channel = supabase
      .channel(`chars-sync-${activeCampaignId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'personagens',
          filter: `campanha_id=eq.${activeCampaignId}`,
        },
        (payload) => {
          if (payload.eventType === 'DELETE') {
            const deletedId = (payload.old as { id?: string })?.id;
            if (!deletedId) return;
            setCharacters((prev) => {
              const remaining = prev.filter((c) => c.id !== deletedId);
              if (activeCharIdRef.current === deletedId) {
                const next = remaining[0] ?? null;
                setActiveCharId(next ? next.id : '');
                setLiveDraft(next ? characterToDraft(next) : null);
              }
              return remaining;
            });
            return;
          }

          if (payload.eventType === 'UPDATE') {
            const incoming = payload.new as Partial<Character> & { id: string };
            setCharacters((prev) => {
              const updatedList = prev.map((c) =>
                c.id === incoming.id ? mergeRealtimeCharacterRow(c, incoming) : c
              );
              if (incoming.id === activeCharIdRef.current && saveTimerRef.current === null) {
                const updatedChar = updatedList.find((c) => c.id === incoming.id);
                if (updatedChar) {
                  setLiveDraft(characterToDraft(updatedChar));
                }
              }
              return updatedList;
            });
          }
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [supabase, activeCampaignId]);

  const persistLiveDraft = useCallback(
    async (targetDraft: SheetDraft, charId: string) => {
      clearDebounceTimer();
      const normalized = normalizeDraftLimits(targetDraft);
      if (
        !charId ||
        !normalized.nome.trim() ||
        !normalized.racaEspecie.trim() ||
        !normalized.classe.trim()
      ) {
        return;
      }
      try {
        setSavingLive(true);
        setError(null);
        const updated = await apiFetch<Character>(`/characters/${charId}`, {
          method: 'PATCH',
          body: JSON.stringify(draftToBody(normalized, actorId)),
        });

        setCharacters((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
        setLiveStatus('Salvo em tempo real');
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Erro ao salvar ficha');
      } finally {
        setSavingLive(false);
      }
    },
    [actorId, clearDebounceTimer]
  );

  const scheduleDebouncedSave = useCallback(
    (nextDraft: SheetDraft, charId: string) => {
      if (!charId) return;
      clearDebounceTimer();
      saveTimerRef.current = window.setTimeout(() => {
        void persistLiveDraft(nextDraft, charId);
      }, 650);
    },
    [clearDebounceTimer, persistLiveDraft]
  );

  function selectCharacterForLive(ch: Character) {
    clearDebounceTimer();
    setActiveCharId(ch.id);
    setLiveDraft(characterToDraft(ch));
    setLiveStatus(null);
    setMode('live');
  }

  async function triggerSheetRoll(
    campId: string,
    charId: string | null,
    label: string,
    expr: string,
    modExtra = 0
  ) {
    if (!campId || !expr.trim()) return;
    try {
      setRollingAction(true);
      setError(null);
      const isD20Expr = expr.trim().toLowerCase() === '1d20';
      const created = await apiFetch<RollEntry>('/rolls', {
        method: 'POST',
        body: JSON.stringify({
          campanha_id: campId,
          personagem_id: charId,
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

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    const targetCampaignId = effectiveCreateCampaignId;
    if (!targetCampaignId || !draft.nome.trim() || !draft.racaEspecie.trim() || !draft.classe.trim()) {
      return;
    }

    try {
      setSubmitting(true);
      setError(null);
      const normalized = normalizeDraftLimits({ ...draft, campanha_id: targetCampaignId });
      const created = await apiFetch<Character>('/characters', {
        method: 'POST',
        body: JSON.stringify(draftToBody(normalized, actorId)),
      });

      setCharacters((prev) => [created, ...prev]);
      setDraft(createEmptyDraft(targetCampaignId));
      setActiveCharId(created.id);
      setLiveDraft(characterToDraft(created));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao criar personagem');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRest(type: 'short' | 'long') {
    if (!activeCharId || !liveDraftRef.current) return;
    clearDebounceTimer();
    const currentSnapshot = liveDraftRef.current;
    try {
      setResting(true);
      setError(null);
      let hitDiceHealed = 0;

      if (type === 'short') {
        const match = currentSnapshot.dadosVida.toLowerCase().match(/d(\d+)/);
        const dieFaces = match ? Math.max(4, Number(match[1])) : 8;
        const conMod = Math.floor((currentSnapshot.scores.constituicao - 10) / 2);
        const rolled = Math.floor(Math.random() * dieFaces) + 1;
        hitDiceHealed = Math.max(1, rolled + conMod);
      }

      const updated = await apiFetch<Character>(`/characters/${activeCharId}/rest`, {
        method: 'POST',
        body: JSON.stringify({ type, hitDiceHealed }),
      });

      setCharacters((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
      setLiveDraft(characterToDraft(updated));
      setLiveStatus(
        type === 'short'
          ? `Descanso curto: +${hitDiceHealed} PV recuperados`
          : 'Descanso longo concluído (PV e espaços restaurados)'
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao realizar descanso');
    } finally {
      setResting(false);
    }
  }

  async function handleDelete(id: string) {
    try {
      setDeletingId(id);
      setError(null);
      await apiFetch<void>(`/characters/${id}`, { method: 'DELETE' });
      const remaining = characters.filter((ch) => ch.id !== id);
      setCharacters(remaining);
      if (activeCharId === id) {
        clearDebounceTimer();
        const next = remaining[0] ?? null;
        setActiveCharId(next ? next.id : '');
        setLiveDraft(next ? characterToDraft(next) : null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao apagar personagem');
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="w-full max-w-6xl space-y-6">
      <div className="grimoire-panel flex flex-wrap items-center justify-between gap-3 rounded-2xl p-3.5">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              clearDebounceTimer();
              setMode('create');
            }}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold tracking-wide transition ${
              mode === 'create' ? 'arcane-btn-primary' : 'arcane-btn-secondary'
            }`}
          >
            <Plus className="h-3.5 w-3.5" />
            Criar Nova Ficha
          </button>
          <button
            type="button"
            onClick={() => {
              if (!liveDraft && characters[0]) {
                setActiveCharId(characters[0].id);
                setLiveDraft(characterToDraft(characters[0]));
              }
              setMode('live');
            }}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold tracking-wide transition ${
              mode === 'live' ? 'arcane-btn-primary' : 'arcane-btn-secondary'
            }`}
          >
            <Pencil className="h-3.5 w-3.5" />
            Acessar &amp; Editar Ficha em Tempo Real
          </button>
        </div>

        {mode === 'live' && characters.length > 0 && (
          <div className="flex items-center gap-2">
            <span className="text-xs text-zinc-300">Personagem:</span>
            <select
              value={activeCharId}
              onChange={(e) => {
                clearDebounceTimer();
                const found = characters.find((c) => c.id === e.target.value);
                if (found) {
                  setActiveCharId(found.id);
                  setLiveDraft(characterToDraft(found));
                  setLiveStatus(null);
                }
              }}
              className="rounded-xl border border-zinc-700/60 bg-zinc-950/75 px-3 py-1.5 text-xs text-zinc-100 focus:border-amber-400 focus:outline-none"
            >
              {characters.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nome} (Nv. {c.nivel} · {c.classe})
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {mode === 'create' ? (
        <form onSubmit={handleCreate} className="grimoire-panel rounded-2xl p-6 space-y-5">
          <CharacterSheetTabs
            current={{ ...draft, campanha_id: effectiveCreateCampaignId }}
            campaigns={campaigns}
            sheetTab={sheetTab}
            onChangeTab={setSheetTab}
            updateFn={(updater) => setDraft((prev) => normalizeDraftLimits(updater(prev)))}
            onApplyClassPreset={() =>
              setDraft((prev) => normalizeDraftLimits(applyClassPresetToDraft(prev, prev.classe.trim())))
            }
            rollMode={rollMode}
            onChangeRollMode={setRollMode}
            onRoll={(label, expr, mod) =>
              triggerSheetRoll(effectiveCreateCampaignId, null, label, expr, mod ?? 0)
            }
            rollingAction={rollingAction}
            savingLive={savingLive}
            liveStatus={liveStatus}
            showLiveStatus={false}
            lastRoll={lastRoll}
            rollAnimKey={rollAnimKey}
          />

          <button
            type="submit"
            disabled={submitting || campaigns.length === 0}
            className="arcane-btn-primary inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            {submitting ? 'Salvando ficha...' : 'Salvar Personagem'}
          </button>
        </form>
      ) : (
        <div className="grimoire-panel rounded-2xl p-6 space-y-4">
          {!liveDraft || !activeCharId ? (
            <p className="text-sm text-zinc-400">Selecione ou crie um personagem para editar.</p>
          ) : (
            <>
              <CharacterSheetTabs
                current={liveDraft}
                campaigns={campaigns}
                sheetTab={sheetTab}
                onChangeTab={setSheetTab}
                updateFn={(updater) => {
                  setLiveStatus(null);
                  setLiveDraft((prev) => {
                    if (!prev) return prev;
                    const next = normalizeDraftLimits(updater(prev));
                    scheduleDebouncedSave(next, activeCharId);
                    return next;
                  });
                }}
                onInstantBlurSave={(next) => {
                  void persistLiveDraft(next, activeCharId);
                }}
                onApplyClassPreset={() => {
                  const next = normalizeDraftLimits(
                    applyClassPresetToDraft(liveDraft, liveDraft.classe.trim())
                  );
                  setLiveDraft(next);
                  void persistLiveDraft(next, activeCharId);
                }}
                onRest={(type) => {
                  void handleRest(type);
                }}
                resting={resting}
                rollMode={rollMode}
                onChangeRollMode={setRollMode}
                onRoll={(label, expr, mod) =>
                  triggerSheetRoll(liveDraft.campanha_id, activeCharId, label, expr, mod ?? 0)
                }
                rollingAction={rollingAction}
                savingLive={savingLive}
                liveStatus={liveStatus}
                showLiveStatus={true}
                lastRoll={lastRoll}
                rollAnimKey={rollAnimKey}
              />

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  disabled={savingLive}
                  onClick={() => {
                    void persistLiveDraft(liveDraft, activeCharId);
                  }}
                  className="arcane-btn-primary inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold disabled:opacity-50"
                >
                  <Save className="h-4 w-4" />
                  {savingLive ? 'Salvando...' : 'Salvar Alterações Agora'}
                </button>
              </div>
            </>
          )}
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-red-500/45 bg-red-950/50 px-4 py-3 text-sm text-red-200">
          {error}
        </div>
      )}

      {loading ? (
        <p className="text-sm text-zinc-400">Carregando personagens...</p>
      ) : characters.length === 0 ? (
        <div className="grimoire-panel rounded-2xl p-8 text-center text-sm text-zinc-400">
          Nenhum personagem cadastrado nesta campanha ainda.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {characters.map((ch) => {
            const hp = getHpBarStyle(ch.pv_atual, ch.pv_max);
            const activeConditions = ch.condicoes ?? [];
            const exhaustion = ch.exaustao ?? 0;

            return (
              <div key={ch.id} className="relic-card rounded-2xl p-5 space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-400/35 bg-amber-500/10 text-amber-400">
                      <Shield className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="font-bold text-base text-zinc-100">{ch.nome}</h3>
                      <p className="text-xs text-zinc-400">
                        Nv. {ch.nivel} · {ch.raca_especie} · {ch.classe}
                        {ch.antecedente ? ` · ${ch.antecedente}` : ''}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => selectCharacterForLive(ch)}
                      className="inline-flex items-center gap-1 rounded-lg border border-amber-400/45 bg-amber-500/10 px-2.5 py-1 text-xs font-semibold text-amber-300 hover:bg-amber-500/20 transition"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Abrir Ficha
                    </button>
                    <button
                      type="button"
                      disabled={deletingId === ch.id}
                      onClick={() => handleDelete(ch.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-red-500/40 bg-red-950/35 px-2.5 py-1 text-xs text-red-300 hover:border-red-400 hover:bg-red-950/60 disabled:opacity-50 transition"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      {deletingId === ch.id ? '...' : 'Apagar'}
                    </button>
                  </div>
                </div>

                {(activeConditions.length > 0 || exhaustion > 0) && (
                  <div className="flex flex-wrap gap-1.5">
                    {exhaustion > 0 && (
                      <span className="rounded-md border border-orange-500/45 bg-orange-500/15 px-2 py-0.5 text-[10px] font-bold text-orange-200">
                        Exaustão {exhaustion}
                      </span>
                    )}
                    {activeConditions.map((cond) => (
                      <span
                        key={cond}
                        className="rounded-md border border-red-500/45 bg-red-500/15 px-2 py-0.5 text-[10px] font-semibold text-red-200"
                      >
                        {cond}
                      </span>
                    ))}
                  </div>
                )}

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] text-zinc-300">
                    <span className="uppercase tracking-wider text-zinc-400">Pontos de Vida</span>
                    <strong className="text-zinc-100">
                      {ch.pv_atual}/{ch.pv_max} ({hp.percent}%)
                    </strong>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full border border-zinc-700/50 bg-zinc-950/90 p-0.5">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${hp.barClass}`}
                      style={{ width: `${hp.percent}%` }}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-5 gap-1.5 text-xs">
                  <div className="rounded-xl border border-zinc-700/45 bg-zinc-950/70 px-2 py-1.5 text-center">
                    <span className="block text-[10px] text-zinc-400">PV</span>
                    <strong className="text-zinc-100">
                      {ch.pv_atual}/{ch.pv_max}
                    </strong>
                  </div>
                  <div className="rounded-xl border border-zinc-700/45 bg-zinc-950/70 px-2 py-1.5 text-center">
                    <span className="block text-[10px] text-zinc-400">CA</span>
                    <strong className="text-zinc-100">{ch.ca}</strong>
                  </div>
                  <div className="rounded-xl border border-zinc-700/45 bg-zinc-950/70 px-2 py-1.5 text-center">
                    <span className="block text-[10px] text-zinc-400">DESL</span>
                    <strong className="text-zinc-100">{ch.deslocamento}pés</strong>
                  </div>
                  <div className="rounded-xl border border-zinc-700/45 bg-zinc-950/70 px-2 py-1.5 text-center">
                    <span className="block text-[10px] text-zinc-400">PASS</span>
                    <strong className="text-amber-400">{ch.sabedoria_passiva}</strong>
                  </div>
                  <div className="rounded-xl border border-zinc-700/45 bg-zinc-950/70 px-2 py-1.5 text-center">
                    <span className="block text-[10px] text-zinc-400">INSP</span>
                    <strong className="text-amber-400">{ch.inspiracao}</strong>
                  </div>
                </div>

                <div className="grid grid-cols-6 gap-1.5 pt-0.5 text-center text-xs">
                  {ABILITIES.map((ab) => (
                    <div
                      key={ab.key}
                      className="rounded-xl border border-zinc-700/40 bg-zinc-950/70 py-1.5"
                    >
                      <span className="block text-[10px] font-semibold text-zinc-400">{ab.short}</span>
                      <span className="block font-bold text-zinc-100">{ch[ab.key]}</span>
                      <span className="block text-[11px] font-semibold text-amber-400">
                        {fmtMod(ch.modificadores?.[ab.key] ?? Math.floor(((ch[ab.key] ?? 10) - 10) / 2))}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}