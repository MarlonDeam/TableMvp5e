import { Heart } from 'lucide-react';

export interface ShieldPlayerCharacter {
  id: string;
  nome: string;
  classe: string;
  nivel: number;
  ca: number;
  pv_atual: number;
  pv_max: number;
  destreza?: number;
  modificadores?: {
    destreza?: number;
  };
}

interface PlayersHpDrawerTabProps {
  characters: ShieldPlayerCharacter[];
  loadingChars: boolean;
  updatingHpId: string | null;
  onRefresh: () => void;
  onAdjustHp: (ch: ShieldPlayerCharacter, delta: number) => void;
}

export function PlayersHpDrawerTab({
  characters,
  loadingChars,
  updatingHpId,
  onRefresh,
  onAdjustHp,
}: PlayersHpDrawerTabProps) {
  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5 font-bold text-zinc-100">
          <Heart className="h-3.5 w-3.5 text-red-400" />
          Vida dos Jogadores
        </span>
        <button
          type="button"
          onClick={onRefresh}
          className="text-[11px] text-amber-300 hover:text-amber-200"
        >
          Atualizar
        </button>
      </div>

      {loadingChars ? (
        <p className="text-zinc-400">Carregando...</p>
      ) : characters.length === 0 ? (
        <p className="text-zinc-400">Nenhum personagem encontrado.</p>
      ) : (
        characters.map((ch) => {
          const maxPv = Math.max(1, ch.pv_max);
          const pct = Math.max(0, Math.min(100, Math.round((ch.pv_atual / maxPv) * 100)));
          const barClass =
            pct > 50 ? 'bg-emerald-500' : pct >= 25 ? 'bg-amber-400' : 'bg-red-500';
          const busy = updatingHpId === ch.id;

          return (
            <div
              key={ch.id}
              className="rounded-lg border border-zinc-700/55 bg-zinc-950/65 p-2.5 space-y-1.5"
            >
              <div className="flex items-center justify-between">
                <span className="truncate font-bold text-zinc-100">{ch.nome}</span>
                <span className="font-extrabold text-amber-300">
                  {ch.pv_atual}/{ch.pv_max}
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-800">
                <div className={`h-full ${barClass}`} style={{ width: `${pct}%` }} />
              </div>
              <div className="grid grid-cols-4 gap-1 text-[10px]">
                {[-5, -1, 1, 5].map((delta) => (
                  <button
                    key={delta}
                    type="button"
                    disabled={busy}
                    onClick={() => onAdjustHp(ch, delta)}
                    className="rounded border border-zinc-700/60 bg-zinc-900 py-1 font-semibold text-zinc-200 hover:border-amber-400"
                  >
                    {delta > 0 ? `+${delta}` : delta}
                  </button>
                ))}
              </div>
            </div>
          );
        })
      )}
    </div>
  );
}
