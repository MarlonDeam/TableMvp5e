import type { RollMode } from '../types/character';

export interface RollGroupDetail {
  faces: number;
  values: number[];
  subtotal: number;
  kept?: number;
  dropped?: number;
  mode?: RollMode;
}

export interface RollEntry {
  id: string;
  campanha_id: string;
  personagem_id: string | null;
  autor_id?: string;
  expressao: string;
  resultado_total: number;
  detalhes?: {
    rolls?: RollGroupDetail[];
    modifier?: number;
    mode?: RollMode;
  };
  criado_em?: string;
}

export interface ParsedRollInfo {
  natural: number;
  values: number[];
  faces: number | null;
  modifier: number;
  mode: RollMode;
  isCritSuccess: boolean;
  isCritFail: boolean;
}

export function extractRollInfo(roll: RollEntry): ParsedRollInfo {
  const firstGroup = roll.detalhes?.rolls?.[0];
  const values = Array.isArray(firstGroup?.values) ? firstGroup.values : [];
  const faces = typeof firstGroup?.faces === 'number' ? firstGroup.faces : null;
  const modifier = typeof roll.detalhes?.modifier === 'number' ? roll.detalhes.modifier : 0;
  const mode: RollMode = firstGroup?.mode ?? roll.detalhes?.mode ?? 'normal';

  const natural =
    typeof firstGroup?.kept === 'number'
      ? firstGroup.kept
      : values.length > 0
        ? values[0]
        : roll.resultado_total - modifier;

  const isD20Check = faces === 20 && (values.length <= 1 || mode !== 'normal');
  return {
    natural,
    values,
    faces,
    modifier,
    mode,
    isCritSuccess: isD20Check && natural === 20,
    isCritFail: isD20Check && natural === 1,
  };
}
