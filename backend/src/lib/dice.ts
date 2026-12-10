import { randomInt } from 'crypto';

export type RollMode = 'normal' | 'vantagem' | 'desvantagem';

export interface RollGroupResult {
  faces: number;
  values: number[];
  subtotal: number;
  kept?: number;
  dropped?: number;
  mode?: RollMode;
}

export interface RollEvaluation {
  expressao: string;
  resultado_total: number;
  detalhes: {
    rolls: RollGroupResult[];
    modifier: number;
    mode: RollMode;
  };
}

export function evaluateDiceExpression(
  rawExpr: string,
  extraMod = 0,
  mode: RollMode = 'normal'
): RollEvaluation {
  let cleaned = rawExpr.replace(/\s+/g, '').toLowerCase();
  if (!cleaned) {
    throw new Error('Expressão vazia. Use algo como 1d20, 2d6+3 ou 1d20+1d4.');
  }

  let effectiveMode: RollMode = mode;
  const advMatch = cleaned.match(/^2d20k([hl])1(.*)$/);
  if (advMatch) {
    effectiveMode = advMatch[1] === 'h' ? 'vantagem' : 'desvantagem';
    cleaned = `1d20${advMatch[2]}`;
  }

  const tokens = cleaned.match(/[+-]?[^+-]+/g);
  if (!tokens || tokens.join('') !== cleaned) {
    throw new Error('Expressão inválida. Use algo como 1d20, 2d6+3 ou 1d20+1d4.');
  }

  const rolls: RollGroupResult[] = [];
  let flatModifier = 0;

  for (let idx = 0; idx < tokens.length; idx++) {
    const token = tokens[idx];
    const diceMatch = token.match(/^([+-]?)(\d*)d(\d+)$/);
    if (diceMatch) {
      const sign = diceMatch[1] === '-' ? -1 : 1;
      const count = Math.min(50, Math.max(1, Number(diceMatch[2] || 1)));
      const faces = Math.min(1000, Math.max(2, Number(diceMatch[3])));

      if (idx === 0 && sign === 1 && count === 1 && faces === 20 && effectiveMode !== 'normal') {
        const r1 = randomInt(1, 21);
        const r2 = randomInt(1, 21);
        const kept = effectiveMode === 'vantagem' ? Math.max(r1, r2) : Math.min(r1, r2);
        const dropped = kept === r1 ? r2 : r1;
        rolls.push({
          faces: 20,
          values: [kept, dropped],
          subtotal: kept,
          kept,
          dropped,
          mode: effectiveMode,
        });
      } else {
        const values: number[] = [];
        for (let i = 0; i < count; i++) {
          values.push(randomInt(1, faces + 1));
        }
        const subtotal = sign * values.reduce((acc, v) => acc + v, 0);
        rolls.push({ faces, values, subtotal });
      }
      continue;
    }

    if (/^[+-]?\d+$/.test(token)) {
      flatModifier += Number(token);
      continue;
    }

    throw new Error('Expressão inválida. Use algo como 1d20, 2d6+3 ou 1d20+1d4.');
  }

  if (rolls.length === 0) {
    throw new Error('Inclua pelo menos um dado na expressão (ex: 1d20).');
  }

  const normalizedExtraMod = Number.isFinite(extraMod) ? Math.trunc(extraMod) : 0;
  const totalMod = flatModifier + normalizedExtraMod;
  const diceTotal = rolls.reduce((acc, group) => acc + group.subtotal, 0);
  const resultado_total = diceTotal + totalMod;

  const baseExpr =
    normalizedExtraMod !== 0
      ? `${cleaned}${normalizedExtraMod > 0 ? `+${normalizedExtraMod}` : normalizedExtraMod}`
      : cleaned;
  const expressao =
    effectiveMode !== 'normal' && rolls[0]?.mode
      ? `${baseExpr} (${effectiveMode})`
      : baseExpr;

  return {
    expressao,
    resultado_total,
    detalhes: {
      rolls,
      modifier: totalMod,
      mode: rolls[0]?.mode ?? 'normal',
    },
  };
}
