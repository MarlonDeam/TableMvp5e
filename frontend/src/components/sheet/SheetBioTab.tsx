import type { SheetDraft } from '../../types/character';
import { SHEET_INPUT_CLS, SHEET_LABEL_CLS, SHEET_SUBPANEL_CLS } from './sheetStyles';

interface SheetBioTabProps {
  current: SheetDraft;
  updateFn: (updater: (prev: SheetDraft) => SheetDraft) => void;
  onInstantBlurSave?: (nextDraft: SheetDraft) => void;
}

export function SheetBioTab({ current, updateFn, onInstantBlurSave }: SheetBioTabProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div className={`${SHEET_SUBPANEL_CLS} p-3 space-y-2.5`}>
        <h3 className="text-xs font-bold tracking-wide text-amber-400">
          Aparência do Personagem
        </h3>
        <div className="grid grid-cols-3 gap-2">
          {(
            [
              ['idade', 'Idade'],
              ['altura', 'Altura'],
              ['peso', 'Peso'],
              ['olhos', 'Olhos'],
              ['pele', 'Pele'],
              ['cabelos', 'Cabelos'],
            ] as const
          ).map(([field, lbl]) => (
            <div key={field}>
              <label className={SHEET_LABEL_CLS}>{lbl}</label>
              <input
                value={current[field]}
                onChange={(e) => updateFn((p) => ({ ...p, [field]: e.target.value }))}
                onBlur={() => onInstantBlurSave?.(current)}
                className={SHEET_INPUT_CLS}
              />
            </div>
          ))}
        </div>
        <div>
          <label className={SHEET_LABEL_CLS}>Descrição Visual</label>
          <textarea
            rows={3}
            value={current.aparenciaDesc}
            onChange={(e) => updateFn((p) => ({ ...p, aparenciaDesc: e.target.value }))}
            onBlur={() => onInstantBlurSave?.(current)}
            className={SHEET_INPUT_CLS}
          />
        </div>
      </div>

      <div className={`${SHEET_SUBPANEL_CLS} p-3 space-y-2.5`}>
        <h3 className="text-xs font-bold tracking-wide text-amber-400">
          História e Organizações
        </h3>
        <div>
          <label className={SHEET_LABEL_CLS}>História do Personagem</label>
          <textarea
            rows={3}
            value={current.historia}
            onChange={(e) => updateFn((p) => ({ ...p, historia: e.target.value }))}
            onBlur={() => onInstantBlurSave?.(current)}
            className={SHEET_INPUT_CLS}
          />
        </div>
        <div>
          <label className={SHEET_LABEL_CLS}>Aliados e Organizações</label>
          <textarea
            rows={2}
            value={current.aliados}
            onChange={(e) => updateFn((p) => ({ ...p, aliados: e.target.value }))}
            onBlur={() => onInstantBlurSave?.(current)}
            className={SHEET_INPUT_CLS}
          />
        </div>
        <div>
          <label className={SHEET_LABEL_CLS}>Outras Características e Habilidades</label>
          <textarea
            rows={2}
            value={current.outrasCarac}
            onChange={(e) => updateFn((p) => ({ ...p, outrasCarac: e.target.value }))}
            onBlur={() => onInstantBlurSave?.(current)}
            className={SHEET_INPUT_CLS}
          />
        </div>
      </div>
    </div>
  );
}
