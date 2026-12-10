import type { FormEvent } from 'react';
import { ChevronRight, Dices, ListOrdered, Trash2, UserPlus } from 'lucide-react';
import type { InitiativeEntry } from '../../utils/masterShieldState';

interface InitiativeDrawerTabProps {
  roundNumber: number;
  orderedEntries: InitiativeEntry[];
  effectiveActiveTurnId: string | null;
  enemyName: string;
  enemyInitValue: number;
  enemyDexMod: number;
  onChangeEnemyName: (v: string) => void;
  onChangeEnemyInit: (v: number) => void;
  onChangeEnemyDexMod: (v: number) => void;
  onAddEnemy: (e: FormEvent) => void;
  onRollAll: () => void;
  onNextTurn: () => void;
  onSelectTurn: (id: string) => void;
  onSetInitiative: (id: string, val: number) => void;
  onRollEntry: (id: string) => void;
  onRemoveEnemy: (id: string) => void;
  onClearEnemies: () => void;
}

export function InitiativeDrawerTab({
  roundNumber,
  orderedEntries,
  effectiveActiveTurnId,
  enemyName,
  enemyInitValue,
  enemyDexMod,
  onChangeEnemyName,
  onChangeEnemyInit,
  onChangeEnemyDexMod,
  onAddEnemy,
  onRollAll,
  onNextTurn,
  onSelectTurn,
  onSetInitiative,
  onRollEntry,
  onRemoveEnemy,
  onClearEnemies,
}: InitiativeDrawerTabProps) {
  const hasEnemies = orderedEntries.some((entry) => entry.kind === 'enemy');

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5 font-bold text-zinc-100">
          <ListOrdered className="h-3.5 w-3.5 text-amber-400" />
          Rodada {roundNumber}
        </span>
        <div className="flex gap-1">
          <button
            type="button"
            onClick={onRollAll}
            className="rounded border border-amber-500/40 bg-amber-600/20 px-2 py-1 text-[11px] font-semibold text-amber-200"
          >
            Rolar 1d20
          </button>
          <button
            type="button"
            onClick={onNextTurn}
            className="inline-flex items-center gap-0.5 rounded border border-zinc-700/60 bg-zinc-900 px-2 py-1 text-[11px] font-semibold text-zinc-200 hover:border-amber-400"
          >
            Turno
            <ChevronRight className="h-3 w-3" />
          </button>
        </div>
      </div>

      <form onSubmit={onAddEnemy} className="space-y-1.5">
        <div className="flex gap-1">
          <input
            type="text"
            value={enemyName}
            onChange={(e) => onChangeEnemyName(e.target.value)}
            placeholder="Inimigo..."
            className="min-w-0 flex-1 rounded border border-zinc-700/60 bg-zinc-950/80 px-2 py-1 text-zinc-100"
          />
          <input
            type="number"
            value={enemyInitValue}
            onChange={(e) => onChangeEnemyInit(Number(e.target.value) || 0)}
            title="Iniciativa inicial"
            className="w-11 rounded border border-zinc-700/60 bg-zinc-950/80 px-1 py-1 text-center text-amber-300"
          />
          <input
            type="number"
            value={enemyDexMod}
            onChange={(e) => onChangeEnemyDexMod(Number(e.target.value) || 0)}
            title="Modificador de DES"
            className="w-11 rounded border border-zinc-700/60 bg-zinc-950/80 px-1 py-1 text-center text-zinc-300"
          />
          <button
            type="submit"
            title="Adicionar inimigo"
            className="rounded border border-zinc-700/60 bg-zinc-900 px-2 text-amber-300 hover:border-amber-400"
          >
            <UserPlus className="h-3.5 w-3.5" />
          </button>
        </div>
        <p className="text-[10px] text-zinc-500">Campos numéricos: Iniciativa inicial e Mod. DES</p>
      </form>

      {hasEnemies && (
        <button
          type="button"
          onClick={onClearEnemies}
          className="w-full rounded border border-red-500/35 bg-red-950/35 py-1 text-[10px] font-semibold text-red-300 hover:border-red-400"
        >
          Limpar todos os inimigos
        </button>
      )}

      <div className="space-y-1.5">
        {orderedEntries.map((entry, idx) => {
          const isCurrent = entry.id === effectiveActiveTurnId;
          return (
            <div
              key={entry.id}
              onClick={() => onSelectTurn(entry.id)}
              className={`flex cursor-pointer items-center justify-between rounded-lg border px-2.5 py-1.5 ${
                isCurrent
                  ? 'border-amber-400 bg-amber-500/20 text-zinc-50'
                  : 'border-zinc-700/50 bg-zinc-950/60 text-zinc-300'
              }`}
            >
              <div className="min-w-0 pr-2">
                <span className="block truncate font-semibold">
                  {idx + 1}. {entry.name}
                </span>
                <span className="block truncate text-[10px] text-zinc-400">{entry.subtitle}</span>
              </div>
              <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                <input
                  type="number"
                  value={entry.initiative}
                  onChange={(e) => onSetInitiative(entry.id, Number(e.target.value) || 0)}
                  className="w-11 rounded border border-zinc-700/60 bg-zinc-900 px-1 py-0.5 text-center font-bold text-amber-300"
                />
                <button
                  type="button"
                  onClick={() => onRollEntry(entry.id)}
                  title="Rolar 1d20 + DES"
                  className="rounded p-1 text-amber-300 hover:bg-zinc-800"
                >
                  <Dices className="h-3.5 w-3.5" />
                </button>
                {entry.kind === 'enemy' && (
                  <button
                    type="button"
                    onClick={() => onRemoveEnemy(entry.id)}
                    title="Remover inimigo"
                    className="rounded p-1 text-zinc-500 hover:text-red-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
