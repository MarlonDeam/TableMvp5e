import { Trash2 } from 'lucide-react';
import type { SheetDraft } from '../../types/character';
import { SHEET_INPUT_CLS, SHEET_LABEL_CLS, SHEET_SUBPANEL_CLS } from './sheetStyles';

interface SheetSpellsTabProps {
  current: SheetDraft;
  updateFn: (updater: (prev: SheetDraft) => SheetDraft) => void;
  onInstantBlurSave?: (nextDraft: SheetDraft) => void;
}

export function SheetSpellsTab({ current, updateFn, onInstantBlurSave }: SheetSpellsTabProps) {
  return (
    <div className={`${SHEET_SUBPANEL_CLS} p-4 space-y-4`}>
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
        <div>
          <label className={SHEET_LABEL_CLS}>Classe de Conjurador</label>
          <input
            value={current.conjClasse}
            onChange={(e) => updateFn((p) => ({ ...p, conjClasse: e.target.value }))}
            onBlur={() => onInstantBlurSave?.(current)}
            placeholder="Mago, Clérigo..."
            className={SHEET_INPUT_CLS}
          />
        </div>
        <div>
          <label className={SHEET_LABEL_CLS}>Habilidade Chave</label>
          <input
            value={current.conjHabilidade}
            onChange={(e) => updateFn((p) => ({ ...p, conjHabilidade: e.target.value }))}
            onBlur={() => onInstantBlurSave?.(current)}
            placeholder="INT, SAB ou CAR"
            className={SHEET_INPUT_CLS}
          />
        </div>
        <div>
          <label className={SHEET_LABEL_CLS}>CD do TR</label>
          <input
            type="number"
            value={current.conjCdTr}
            onChange={(e) => updateFn((p) => ({ ...p, conjCdTr: e.target.value }))}
            onBlur={() => onInstantBlurSave?.(current)}
            placeholder="13"
            className={SHEET_INPUT_CLS}
          />
        </div>
        <div>
          <label className={SHEET_LABEL_CLS}>Bônus de Ataque</label>
          <input
            type="number"
            value={current.conjBonusAtaque}
            onChange={(e) => updateFn((p) => ({ ...p, conjBonusAtaque: e.target.value }))}
            onBlur={() => onInstantBlurSave?.(current)}
            placeholder="+5"
            className={SHEET_INPUT_CLS}
          />
        </div>
      </div>

      <div>
        <label className={SHEET_LABEL_CLS}>Truques (separados por vírgula ou linha)</label>
        <textarea
          rows={2}
          value={current.truquesTexto}
          onChange={(e) => updateFn((p) => ({ ...p, truquesTexto: e.target.value }))}
          onBlur={() => onInstantBlurSave?.(current)}
          placeholder="Prestidigitação, Raio de Fogo..."
          className={SHEET_INPUT_CLS}
        />
      </div>

      <div className="space-y-2">
        <label className="text-xs font-bold tracking-wide text-zinc-200">
          Espaços de Magia por Círculo (clique nos pontos para gastar/recuperar)
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((lvl) => {
            const key = String(lvl);
            const slot = current.espacosMagia[key] ?? { max: 0, used: 0 };
            return (
              <div
                key={key}
                className="rounded-xl border border-zinc-700/45 bg-zinc-900/55 px-3 py-2 flex items-center justify-between gap-2 text-xs"
              >
                <span className="font-bold text-amber-300 shrink-0">{lvl}º Círc.</span>
                <div className="flex flex-wrap items-center gap-1">
                  {Array.from({ length: slot.max }).map((_, i) => {
                    const spent = i < slot.used;
                    return (
                      <button
                        key={i}
                        type="button"
                        onClick={() => {
                          const nextUsed = spent ? i : i + 1;
                          updateFn((p) => ({
                            ...p,
                            espacosMagia: {
                              ...p.espacosMagia,
                              [key]: { max: slot.max, used: nextUsed },
                            },
                          }));
                        }}
                        title={
                          spent ? 'Gasto (clique para restaurar)' : 'Disponível (clique para gastar)'
                        }
                        className={`h-3.5 w-3.5 rounded-full border transition ${
                          spent
                            ? 'border-zinc-600 bg-zinc-800'
                            : 'border-amber-300 bg-amber-400 shadow-[0_0_6px_rgba(245,158,11,0.5)]'
                        }`}
                      />
                    );
                  })}
                </div>
                <input
                  type="number"
                  min={0}
                  max={10}
                  value={slot.max}
                  onChange={(e) => {
                    const nextMax = Math.min(10, Math.max(0, Number(e.target.value) || 0));
                    const nextUsed = Math.min(slot.used, nextMax);
                    updateFn((p) => ({
                      ...p,
                      espacosMagia: {
                        ...p.espacosMagia,
                        [key]: { max: nextMax, used: nextUsed },
                      },
                    }));
                  }}
                  onBlur={() => onInstantBlurSave?.(current)}
                  title="Máximo de espaços"
                  className="w-11 rounded-lg border border-zinc-700/60 bg-zinc-950/80 px-1 py-0.5 text-center text-[11px] text-zinc-200"
                />
              </div>
            );
          })}
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label className="text-xs font-bold tracking-wide text-zinc-200">Magias</label>
          <button
            type="button"
            onClick={() =>
              updateFn((p) => ({
                ...p,
                magias: [...p.magias, { nome: '', circulo: 1, preparada: false }],
              }))
            }
            className="text-xs font-semibold text-amber-400 hover:text-amber-300"
          >
            + Adicionar Magia
          </button>
        </div>
        {current.magias.map((sp, idx) => (
          <div
            key={idx}
            className="grid grid-cols-1 sm:grid-cols-[2fr_1fr_auto_auto] gap-2 items-center"
          >
            <input
              type="text"
              placeholder="Nome da magia"
              value={sp.nome}
              onChange={(e) =>
                updateFn((p) => ({
                  ...p,
                  magias: p.magias.map((m, i) =>
                    i === idx ? { ...m, nome: e.target.value } : m
                  ),
                }))
              }
              onBlur={() => onInstantBlurSave?.(current)}
              className={SHEET_INPUT_CLS}
            />
            <input
              type="number"
              min={1}
              max={9}
              value={sp.circulo}
              onChange={(e) =>
                updateFn((p) => ({
                  ...p,
                  magias: p.magias.map((m, i) =>
                    i === idx ? { ...m, circulo: Number(e.target.value) || 1 } : m
                  ),
                }))
              }
              onBlur={() => onInstantBlurSave?.(current)}
              className={SHEET_INPUT_CLS}
            />
            <label className="inline-flex items-center gap-2 text-xs text-zinc-200 px-1">
              <input
                type="checkbox"
                checked={sp.preparada}
                onChange={(e) => {
                  const checked = e.target.checked;
                  updateFn((p) => ({
                    ...p,
                    magias: p.magias.map((m, i) =>
                      i === idx ? { ...m, preparada: checked } : m
                    ),
                  }));
                }}
              />
              Preparada
            </label>
            <button
              type="button"
              onClick={() =>
                updateFn((p) => {
                  const filtered = p.magias.filter((_, i) => i !== idx);
                  return {
                    ...p,
                    magias:
                      filtered.length > 0
                        ? filtered
                        : [{ nome: '', circulo: 1, preparada: false }],
                  };
                })
              }
              title="Remover magia"
              className="rounded-lg border border-zinc-700/60 bg-zinc-950/75 p-2 text-zinc-400 hover:border-red-400/60 hover:text-red-300"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
