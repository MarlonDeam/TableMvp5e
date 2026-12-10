import { useEffect, useState, type FormEvent } from 'react';
import { Eye, EyeOff, NotebookPen, Plus, Trash2 } from 'lucide-react';
import { useTable } from '../context/useTable';
import { apiFetch } from '../lib/api';

interface JournalNote {
  id: string;
  campanha_id: string;
  autor_id: string;
  titulo: string;
  conteudo: string;
  visibilidade: 'publica' | 'mestre';
  atualizado_em: string;
}

export function CampaignJournal() {
  const { activeCampaignId, activeCampaign, actorId, userRole } = useTable();
  const [notes, setNotes] = useState<JournalNote[]>([]);
  const [titulo, setTitulo] = useState('');
  const [conteudo, setConteudo] = useState('');
  const [visibilidade, setVisibilidade] = useState<'publica' | 'mestre'>('publica');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadNotes() {
      if (!activeCampaignId) {
        setNotes([]);
        setLoading(false);
        return;
      }

      try {
        const data = await apiFetch<JournalNote[]>(
          `/notes?campaignId=${encodeURIComponent(activeCampaignId)}`
        );
        if (!active) return;
        setNotes(data);
        setError(null);
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Erro ao carregar diário');
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadNotes();
    return () => {
      active = false;
    };
  }, [activeCampaignId]);

  async function handleCreateNote(e: FormEvent) {
    e.preventDefault();
    if (!activeCampaignId || !titulo.trim()) return;

    try {
      setSubmitting(true);
      setError(null);
      const created = await apiFetch<JournalNote>('/notes', {
        method: 'POST',
        body: JSON.stringify({
          campanha_id: activeCampaignId,
          autor_id: actorId,
          titulo: titulo.trim(),
          conteudo: conteudo.trim(),
          visibilidade,
        }),
      });
      setNotes((prev) => [created, ...prev]);
      setTitulo('');
      setConteudo('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao criar anotação');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeleteNote(id: string) {
    try {
      setError(null);
      await apiFetch<void>(`/notes/${id}`, { method: 'DELETE' });
      setNotes((prev) => prev.filter((n) => n.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao apagar anotação');
    }
  }

  const visibleNotes = notes.filter((n) => n.visibilidade === 'publica' || userRole === 'mestre');

  const inputCls =
    'w-full rounded-xl border border-zinc-700/60 bg-zinc-950/75 px-3.5 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-amber-400 focus:outline-none transition';

  return (
    <div className="w-full max-w-4xl space-y-6">
      <form onSubmit={handleCreateNote} className="grimoire-panel rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-amber-400/40 bg-amber-500/10 text-amber-400">
              <NotebookPen className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-zinc-100">
                Diário — {activeCampaign?.nome ?? 'Selecione uma campanha'}
              </h2>
              <p className="text-xs text-zinc-400">
                Registre pistas, NPCs, resumos de sessão e segredos do mestre.
              </p>
            </div>
          </div>

          <select
            value={visibilidade}
            onChange={(e) => setVisibilidade(e.target.value as 'publica' | 'mestre')}
            className="rounded-xl border border-zinc-700/60 bg-zinc-950/80 px-3 py-1.5 text-xs text-zinc-200"
          >
            <option value="publica">Pública (Grupo)</option>
            <option value="mestre">Secreta (Apenas Mestre)</option>
          </select>
        </div>

        <div className="relic-divider" />

        <input
          type="text"
          required
          value={titulo}
          onChange={(e) => setTitulo(e.target.value)}
          placeholder="Título da anotação (ex: Sessão 04 — O Pacto da Taverna)"
          className={inputCls}
        />

        <textarea
          rows={4}
          value={conteudo}
          onChange={(e) => setConteudo(e.target.value)}
          placeholder="Escreva os acontecimentos, tesouros encontrados, ganchos e lembretes..."
          className={inputCls}
        />

        <button
          type="submit"
          disabled={submitting || !activeCampaignId}
          className="arcane-btn-primary inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold disabled:opacity-50"
        >
          <Plus className="h-4 w-4" />
          {submitting ? 'Registrando...' : 'Salvar no Diário'}
        </button>
      </form>

      {error && (
        <div className="rounded-xl border border-red-500/45 bg-red-950/50 px-4 py-3 text-sm text-red-200">
          {error}
        </div>
      )}

      {loading ? (
        <p className="text-sm text-zinc-400">Carregando diário...</p>
      ) : visibleNotes.length === 0 ? (
        <div className="grimoire-panel rounded-2xl p-8 text-center text-sm text-zinc-400">
          Nenhuma anotação registrada nesta campanha ainda.
        </div>
      ) : (
        <div className="space-y-3">
          {visibleNotes.map((note) => (
            <article key={note.id} className="relic-card rounded-2xl p-5 space-y-2.5">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-base text-amber-300">{note.titulo}</h3>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                        note.visibilidade === 'mestre'
                          ? 'border-purple-400/40 bg-purple-500/15 text-purple-200'
                          : 'border-emerald-400/35 bg-emerald-500/10 text-emerald-200'
                      }`}
                    >
                      {note.visibilidade === 'mestre' ? (
                        <>
                          <EyeOff className="h-3 w-3" />
                          Mestre
                        </>
                      ) : (
                        <>
                          <Eye className="h-3 w-3" />
                          Pública
                        </>
                      )}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleDeleteNote(note.id)}
                  className="rounded-lg border border-red-500/35 bg-red-950/35 p-1.5 text-red-300 hover:border-red-400"
                  title="Apagar anotação"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>

              {note.conteudo && (
                <p className="whitespace-pre-wrap text-xs sm:text-sm text-zinc-200 leading-relaxed">
                  {note.conteudo}
                </p>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
