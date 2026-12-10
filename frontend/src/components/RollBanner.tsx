import { Dice3D } from './Dice3D';
import type { RollBannerData } from '../types/character';

interface RollBannerProps {
  roll: RollBannerData;
  animKey: number;
}

export function RollBanner({ roll, animKey }: RollBannerProps) {
  const isFail = Boolean(roll.isCritFail);
  const isCrit = Boolean(roll.isCritSuccess);

  return (
    <div
      className={`flex items-center justify-between gap-4 rounded-xl border px-4 py-3 text-xs backdrop-blur-md ${
        isFail
          ? 'border-red-500/60 bg-red-950/35'
          : isCrit
            ? 'border-emerald-500/60 bg-emerald-950/35'
            : 'border-amber-500/40 bg-amber-500/10'
      }`}
    >
      <div className="flex items-center gap-3.5">
        <Dice3D
          naturalValue={roll.natural}
          rollingKey={animKey}
          isCritFail={isFail}
          isCritSuccess={isCrit}
        />
        <div>
          <div className="text-sm font-semibold text-zinc-100">
            {roll.label}
            {isFail && (
              <span className="ml-2 text-xs font-bold text-red-400">· FALHA CRÍTICA</span>
            )}
            {isCrit && (
              <span className="ml-2 text-xs font-bold text-emerald-400">· ACERTO CRÍTICO</span>
            )}
          </div>
          <div className="text-zinc-300">
            {roll.expressao} (Natural: <strong>{roll.natural}</strong>
            {roll.values && roll.values.length > 1 ? ` · [${roll.values.join(', ')}]` : ''})
          </div>
        </div>
      </div>

      <span
        className={`font-display text-2xl font-extrabold ${
          isFail ? 'text-red-400' : isCrit ? 'text-emerald-400' : 'text-amber-400'
        }`}
      >
        {roll.total}
      </span>
    </div>
  );
}
