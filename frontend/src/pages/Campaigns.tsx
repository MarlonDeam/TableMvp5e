import { useEffect, useState, type FormEvent } from 'react';
import { Check, Copy, Plus, Swords, Ticket, Trash2 } from 'lucide-react';
import { useTable } from '../context/useTable';
import { apiFetch } from '../lib/api';

interface Campaign {
  id: string;
  nome: string;
  descricao: string | null;
  mestre_id: string;
  versao_regra: '2014' | '2024';
  codigo_convite: string;
  criado_em: string;
}

export function Campaigns() {
  const { actorId, activeCampaignId, setActiveCampaignId, refreshCampaigns, joinCampaignByCode } =
    useTable();
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [nome, setNome] = useState('');
  const [descricao, setDescricao] = useState('');
  const [versaoRegra, setVersaoRegra] = useState<'2014' | '2024'>('2014');
  const [inviteInput, setInviteInput] = useState('');
  const [joining, setJoining] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function fetchCampaigns() {
      try {
        const data = await apiFetch<Campaign[]>('/campaigns');
        if (!active) return;
        setCampaigns(data);
        setError(null);
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Erro desconhecido');
      } finally {
        if (active) setLoading(false);
      }
    }

    void fetchCampaigns();
    return () => {
      active = false;
    };
  }, []);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    if (!nome.trim()) return;

    try {
      setSubmitting(true);
      setError(null);
      const created = await apiFetch<Campaign>('/campaigns', {
        method: 'POST',
        body: JSON.stringify({
          nome: nome.trim(),
          descricao: descricao.trim() || undefined,
          mestre_id: actorId,
          versao_regra: versaoRegra,
        }),
      });

      setCampaigns((prev) => [created, ...prev]);
      setActiveCampaignId(created.id);
      await refreshCampaigns();
      setNome('');
      setDescricao('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao criar campanha');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleJoin(e: FormEvent) {
    e.preventDefault();
    if (!inviteInput.trim()) return;

    try {
      setJoining(true);
      setError(null);
      await joinCampaignByCode(inviteInput);
      const data = await apiFetch<Campaign[]>('/campaigns');
      setCampaigns(data);
      setInviteInput('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao entrar por convite');
    } finally {
      setJoining(false);
    }
  }

  async function handleDelete(id: string) {
    try {
      setDeletingId(id);
      setError(null);
      await apiFetch<void>(`/campaigns/${id}`, { method: 'DELETE' });
      setCampaigns((prev) => prev.filter((c) => c.id !== id));
      await refreshCampaigns();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao apagar campanha');
    } finally {
      setDeletingId(null);
    }
  }

  function copyInvite(id: string, code: string) {
    void navigator.clipboard.writeText(code).then(() => {
      setCopiedId(id);
      setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 1500);
    });
  }

  const inputCls =
    'w-full rounded-xl border border-zinc-700/60 bg-zinc-950/75 px-3.5 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-amber-400 focus:outline-none transition';

  return (
    <div className="w-full max-w-5xl space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <form onSubmit={handleCreate} className="grimoire-panel lg:col-span-2 rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-amber-400/40 bg-amber-500/10 text-amber-400">
              <Plus className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-amber-300">Nova Campanha</h2>
              <p className="text-[11px] text-zinc-400">
                Crie uma nova mesa e compartilhe o código de convite com os jogadores.
              </p>
            </div>
          </div>

          <div className="relic-divider" />

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                Nome da campanha
              </label>
              <input
                type="text"
                required
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                placeholder="Ex: A Mina Perdida de Phandelver"
                className={inputCls}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1.5">Regras</label>
              <select
                value={versaoRegra}
                onChange={(e) => setVersaoRegra(e.target.value as '2014' | '2024')}
                className={inputCls}
              >
                <option value="2014">D&amp;D 5e (2014)</option>
                <option value="2024">D&amp;D 5e (2024)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-300 mb-1.5">
              Descrição (opcional)
            </label>
            <input
              type="text"
              value={descricao}
              onChange={(e) => setDescricao(e.target.value)}
              placeholder="Breve resumo da mesa, ambientação ou nível inicial..."
              className={inputCls}
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="arcane-btn-primary inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            {submitting ? 'Criando...' : 'Criar campanha'}
          </button>
        </form>

        <form onSubmit={handleJoin} className="grimoire-panel rounded-2xl p-6 flex flex-col justify-between gap-4">
          <div className="space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-amber-400/40 bg-amber-500/10 text-amber-400">
                <Ticket className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-base font-bold text-amber-300">Entrar por Convite</h2>
                <p className="text-[11px] text-zinc-400">
                  Junte-se a uma mesa como jogador usando o código.
                </p>
              </div>
            </div>

            <div className="relic-divider" />

            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                Código de convite
              </label>
              <input
                type="text"
                required
                value={inviteInput}
                onChange={(e) => setInviteInput(e.target.value.toUpperCase())}
                placeholder="Ex: A1B2C3D4"
                className={`${inputCls} font-mono uppercase tracking-widest`}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={joining}
            className="arcane-btn-secondary w-full inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold"
          >
            <Ticket className="h-4 w-4 text-amber-400" />
            {joining ? 'Entrando...' : 'Entrar na Mesa'}
          </button>
        </form>
      </div>

      {error && (
        <div className="rounded-xl border border-red-500/45 bg-red-950/50 px-4 py-3 text-sm text-red-200">
          {error}
        </div>
      )}

      {loading ? (
        <p className="text-sm text-zinc-400">Carregando campanhas...</p>
      ) : campaigns.length === 0 ? (
        <div className="grimoire-panel rounded-2xl p-8 text-center text-sm text-zinc-400">
          Nenhuma campanha criada ainda. Crie sua primeira mesa acima!
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {campaigns.map((c) => {
            const isSelected = c.id === activeCampaignId;
            return (
              <div
                key={c.id}
                className={`relic-card rounded-2xl p-5 flex flex-col justify-between gap-4 ${
                  isSelected ? 'border-amber-400/60 shadow-[0_0_24px_rgba(245,158,11,0.12)]' : ''
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-amber-400/35 bg-amber-500/10 text-amber-400">
                        <Swords className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-bold text-base text-zinc-100 truncate">{c.nome}</h3>
                        {isSelected && (
                          <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                            Mesa ativa
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-amber-500/10 text-amber-300 border border-amber-400/30">
                        5e · {c.versao_regra}
                      </span>
                      <button
                        type="button"
                        disabled={deletingId === c.id}
                        onClick={() => handleDelete(c.id)}
                        title="Apagar campanha"
                        className="inline-flex items-center gap-1 rounded-lg border border-red-500/35 bg-red-950/35 px-2.5 py-1 text-xs text-red-300 hover:border-red-400 hover:bg-red-950/60 disabled:opacity-50 transition"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        {deletingId === c.id ? '...' : 'Apagar'}
                      </button>
                    </div>
                  </div>

                  {c.descricao && (
                    <p className="text-xs text-zinc-300/85 leading-relaxed">{c.descricao}</p>
                  )}
                </div>

                <div className="pt-3 border-t border-zinc-700/45 flex items-center justify-between text-xs text-zinc-400">
                  <div className="flex items-center gap-2">
                    <span>Convite:</span>
                    <code className="rounded-md border border-zinc-700/70 bg-zinc-950/85 px-2 py-0.5 font-mono font-semibold tracking-wider text-amber-300">
                      {c.codigo_convite}
                    </code>
                  </div>
                  <div className="flex items-center gap-2">
                    {!isSelected && (
                      <button
                        type="button"
                        onClick={() => setActiveCampaignId(c.id)}
                        className="rounded-lg border border-zinc-700/70 bg-zinc-900/80 px-2.5 py-1 font-semibold text-zinc-200 hover:border-amber-400 hover:text-amber-300"
                      >
                        Selecionar
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => copyInvite(c.id, c.codigo_convite)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/30 bg-amber-500/10 px-2.5 py-1 font-semibold text-amber-300 hover:border-amber-400 hover:bg-amber-500/20"
                    >
                      {copiedId === c.id ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-400" />
                          <span className="text-emerald-300">Copiado!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          <span>Copiar</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
