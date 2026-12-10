import { isValidUuid } from './httpErrors';

export const SKILLS_5E = [
  { id: 'acrobacia', label: 'Acrobacia', ability: 'destreza' },
  { id: 'arcanismo', label: 'Arcanismo', ability: 'inteligencia' },
  { id: 'atletismo', label: 'Atletismo', ability: 'forca' },
  { id: 'atuacao', label: 'Atuação', ability: 'carisma' },
  { id: 'blefar', label: 'Blefar', ability: 'carisma' },
  { id: 'furtividade', label: 'Furtividade', ability: 'destreza' },
  { id: 'historia', label: 'História', ability: 'inteligencia' },
  { id: 'intimidacao', label: 'Intimidação', ability: 'carisma' },
  { id: 'intuicao', label: 'Intuição', ability: 'sabedoria' },
  { id: 'investigacao', label: 'Investigação', ability: 'inteligencia' },
  { id: 'lidar_com_animais', label: 'Lidar com Animais', ability: 'sabedoria' },
  { id: 'medicina', label: 'Medicina', ability: 'sabedoria' },
  { id: 'natureza', label: 'Natureza', ability: 'inteligencia' },
  { id: 'percepcao', label: 'Percepção', ability: 'sabedoria' },
  { id: 'persuasao', label: 'Persuasão', ability: 'carisma' },
  { id: 'prestidigitacao', label: 'Prestidigitação', ability: 'destreza' },
  { id: 'religiao', label: 'Religião', ability: 'inteligencia' },
  { id: 'sobrevivencia', label: 'Sobrevivência', ability: 'sabedoria' },
] as const;

export function calcModifier(score: number): number {
  return Math.floor((score - 10) / 2);
}

export function calcProficiencyBonus(level: number): number {
  return Math.floor((level - 1) / 4) + 2;
}

function parseBoundedNumber(raw: unknown, min: number, max: number | null, fallback: number): number {
  if (raw === '' || raw === null || raw === undefined) return fallback;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed)) return fallback;
  const floored = Math.floor(parsed);
  if (max !== null) return Math.min(max, Math.max(min, floored));
  return Math.max(min, floored);
}

function optionalTrimmedString(raw: unknown): string | null {
  const str = String(raw ?? '').trim();
  return str || null;
}

export function enrichCharacter(char: Record<string, any>) {
  const modificadores = {
    forca: calcModifier(char.forca),
    destreza: calcModifier(char.destreza),
    constituicao: calcModifier(char.constituicao),
    inteligencia: calcModifier(char.inteligencia),
    sabedoria: calcModifier(char.sabedoria),
    carisma: calcModifier(char.carisma),
  };

  const bonus_proficiencia = calcProficiencyBonus(char.nivel);
  const trSet = new Set<string>(Array.isArray(char.proficiencias_tr) ? char.proficiencias_tr : []);
  const skillSet = new Set<string>(
    Array.isArray(char.pericias_treinadas) ? char.pericias_treinadas : []
  );

  const testes_resistencia = {
    forca: modificadores.forca + (trSet.has('forca') ? bonus_proficiencia : 0),
    destreza: modificadores.destreza + (trSet.has('destreza') ? bonus_proficiencia : 0),
    constituicao: modificadores.constituicao + (trSet.has('constituicao') ? bonus_proficiencia : 0),
    inteligencia: modificadores.inteligencia + (trSet.has('inteligencia') ? bonus_proficiencia : 0),
    sabedoria: modificadores.sabedoria + (trSet.has('sabedoria') ? bonus_proficiencia : 0),
    carisma: modificadores.carisma + (trSet.has('carisma') ? bonus_proficiencia : 0),
  };

  const pericias: Record<string, number> = {};
  for (const skill of SKILLS_5E) {
    const baseMod = modificadores[skill.ability];
    pericias[skill.id] = baseMod + (skillSet.has(skill.id) ? bonus_proficiencia : 0);
  }

  const sabedoria_passiva = 10 + (pericias.percepcao ?? modificadores.sabedoria);

  return {
    ...char,
    inspiracao: Number(char.inspiracao) || 0,
    condicoes: Array.isArray(char.condicoes) ? char.condicoes : [],
    exaustao: parseBoundedNumber(char.exaustao, 0, 6, 0),
    espacos_magia: normalizeSpellSlots(char.espacos_magia),
    modificadores,
    bonus_proficiencia,
    testes_resistencia,
    pericias,
    sabedoria_passiva,
    acesso_restrito: false,
  };
}

export function summarizeCharacterForPeer(char: Record<string, any>) {
  return {
    id: char.id,
    campanha_id: char.campanha_id,
    jogador_id: char.jogador_id,
    nome: char.nome,
    nome_jogador: char.nome_jogador ?? null,
    raca_especie: char.raca_especie,
    classe: char.classe,
    nivel: char.nivel,
    pv_max: parseBoundedNumber(char.pv_max, 1, null, 10),
    pv_atual: parseBoundedNumber(char.pv_atual, 0, null, 0),
    pv_temporarios: parseBoundedNumber(char.pv_temporarios, 0, null, 0),
    ca: parseBoundedNumber(char.ca, 1, null, 10),
    exaustao: parseBoundedNumber(char.exaustao, 0, 6, 0),
    acesso_restrito: true,
  };
}

export function projectCharacterForViewer(
  char: Record<string, any>,
  viewerId: string | null | undefined,
  campaignMasterId: string | null | undefined
) {
  const isMaster = Boolean(viewerId && campaignMasterId && viewerId === campaignMasterId);
  const isOwner = Boolean(viewerId && char.jogador_id && viewerId === char.jogador_id);

  if (isMaster || isOwner) {
    return enrichCharacter(char);
  }
  return summarizeCharacterForPeer(char);
}

export interface SpellSlotLevel {
  max: number;
  used: number;
}

export function normalizeSpellSlots(raw: any): Record<string, SpellSlotLevel> {
  const result: Record<string, SpellSlotLevel> = {};
  if (!raw || typeof raw !== 'object') return result;
  for (let lvl = 1; lvl <= 9; lvl++) {
    const key = String(lvl);
    const entry = raw[key];
    if (entry && typeof entry === 'object') {
      const max = parseBoundedNumber(entry.max, 0, 10, 0);
      const used = parseBoundedNumber(entry.used, 0, max, 0);
      if (max > 0 || used > 0) {
        result[key] = { max, used };
      }
    }
  }
  return result;
}

export function normalizeConditions(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item) => String(item).trim())
    .filter(Boolean)
    .slice(0, 20);
}

export function applyCharacterRest(
  char: Record<string, any>,
  restType: 'short' | 'long',
  hitDiceHealed = 0
): Record<string, any> {
  const pvMax = parseBoundedNumber(char.pv_max, 1, null, 10);
  const pvAtual = parseBoundedNumber(char.pv_atual, 0, pvMax, pvMax);

  if (restType === 'short') {
    const heal = parseBoundedNumber(hitDiceHealed, 0, 200, 0);
    return {
      pv_atual: Math.min(pvMax, pvAtual + heal),
    };
  }

  const currentSlots = normalizeSpellSlots(char.espacos_magia);
  const restoredSlots: Record<string, SpellSlotLevel> = {};
  for (const [lvl, entry] of Object.entries(currentSlots)) {
    restoredSlots[lvl] = { max: entry.max, used: 0 };
  }

  const currentExhaustion = parseBoundedNumber(char.exaustao, 0, 6, 0);

  return {
    pv_atual: pvMax,
    pv_temporarios: 0,
    testes_morte: { sucessos: 0, fracassos: 0 },
    espacos_magia: restoredSlots,
    exaustao: Math.max(0, currentExhaustion - 1),
  };
}

function normalizeDeathSaves(raw: any) {
  return {
    sucessos: parseBoundedNumber(raw?.sucessos, 0, 3, 0),
    fracassos: parseBoundedNumber(raw?.fracassos, 0, 3, 0),
  };
}

function normalizeCoins(raw: any) {
  return {
    pc: parseBoundedNumber(raw?.pc, 0, null, 0),
    pp: parseBoundedNumber(raw?.pp, 0, null, 0),
    pe: parseBoundedNumber(raw?.pe, 0, null, 0),
    po: parseBoundedNumber(raw?.po, 0, null, 0),
    pl: parseBoundedNumber(raw?.pl, 0, null, 0),
  };
}

function normalizeAppearance(raw: any) {
  return {
    idade: String(raw?.idade ?? ''),
    altura: String(raw?.altura ?? ''),
    peso: String(raw?.peso ?? ''),
    olhos: String(raw?.olhos ?? ''),
    pele: String(raw?.pele ?? ''),
    cabelos: String(raw?.cabelos ?? ''),
    descricao: String(raw?.descricao ?? ''),
    aliados: String(raw?.aliados ?? ''),
    historia: String(raw?.historia ?? ''),
    outras_caracteristicas: String(raw?.outras_caracteristicas ?? ''),
  };
}

function normalizeSpellcasting(raw: any) {
  return {
    classe: String(raw?.classe ?? ''),
    habilidade: String(raw?.habilidade ?? ''),
    cd_tr:
      raw?.cd_tr !== '' && raw?.cd_tr != null && Number.isFinite(Number(raw.cd_tr))
        ? Number(raw.cd_tr)
        : null,
    bonus_ataque:
      raw?.bonus_ataque !== '' && raw?.bonus_ataque != null && Number.isFinite(Number(raw.bonus_ataque))
        ? Number(raw.bonus_ataque)
        : null,
    truques: Array.isArray(raw?.truques) ? raw.truques : [],
    magias: Array.isArray(raw?.magias) ? raw.magias : [],
  };
}

export function buildCharacterCreatePayload(body: Record<string, any>) {
  const nivel = parseBoundedNumber(body.nivel, 1, 20, 1);
  const forca = parseBoundedNumber(body.forca, 1, 30, 10);
  const destreza = parseBoundedNumber(body.destreza, 1, 30, 10);
  const constituicao = parseBoundedNumber(body.constituicao, 1, 30, 10);
  const inteligencia = parseBoundedNumber(body.inteligencia, 1, 30, 10);
  const sabedoria = parseBoundedNumber(body.sabedoria, 1, 30, 10);
  const carisma = parseBoundedNumber(body.carisma, 1, 30, 10);

  const pv_max = parseBoundedNumber(body.pv_max, 1, null, Math.max(1, 10 + calcModifier(constituicao)));
  const pv_atual = parseBoundedNumber(body.pv_atual, 0, null, pv_max);
  const pv_temporarios = parseBoundedNumber(body.pv_temporarios, 0, null, 0);
  const ca = parseBoundedNumber(body.ca, 1, null, Math.max(1, 10 + calcModifier(destreza)));
  const deslocamento = parseBoundedNumber(body.deslocamento, 0, null, 30);

  return {
    campanha_id: String(body.campanha_id).trim(),
    jogador_id: String(body.jogador_id).trim(),
    nome: String(body.nome).trim(),
    nome_jogador: optionalTrimmedString(body.nome_jogador),
    raca_especie: String(body.raca_especie).trim(),
    classe: String(body.classe).trim(),
    nivel,
    antecedente: optionalTrimmedString(body.antecedente),
    tendencia: optionalTrimmedString(body.tendencia),
    xp: parseBoundedNumber(body.xp, 0, null, 0),
    inspiracao: parseBoundedNumber(body.inspiracao, 0, null, 0),
    forca,
    destreza,
    constituicao,
    inteligencia,
    sabedoria,
    carisma,
    pv_max,
    pv_atual,
    pv_temporarios,
    ca,
    deslocamento,
    dados_vida: String(body.dados_vida ?? `${nivel}d8`).trim() || `${nivel}d8`,
    testes_morte: normalizeDeathSaves(body.testes_morte),
    proficiencias_tr: Array.isArray(body.proficiencias_tr) ? body.proficiencias_tr : [],
    pericias_treinadas: Array.isArray(body.pericias_treinadas) ? body.pericias_treinadas : [],
    tracos_personalidade: optionalTrimmedString(body.tracos_personalidade),
    ideais: optionalTrimmedString(body.ideais),
    ligacoes: optionalTrimmedString(body.ligacoes),
    defeitos: optionalTrimmedString(body.defeitos),
    idiomas_proficiencias: optionalTrimmedString(body.idiomas_proficiencias),
    caracteristicas_habilidades: optionalTrimmedString(body.caracteristicas_habilidades),
    ataques_magias: Array.isArray(body.ataques_magias) ? body.ataques_magias : [],
    inventario: Array.isArray(body.inventario) ? body.inventario : [],
    moedas: normalizeCoins(body.moedas),
    aparencia: normalizeAppearance(body.aparencia),
    conjuracao: normalizeSpellcasting(body.conjuracao),
    espacos_magia: normalizeSpellSlots(body.espacos_magia),
    condicoes: normalizeConditions(body.condicoes),
    exaustao: parseBoundedNumber(body.exaustao, 0, 6, 0),
  };
}

export function buildCharacterPatchPayload(body: Record<string, any>): {
  payload: Record<string, any>;
  error?: string;
} {
  const payload: Record<string, any> = {};

  if ('nome' in body && body.nome !== undefined) {
    const trimmed = String(body.nome).trim();
    if (!trimmed) return { payload, error: 'nome não pode ser vazio' };
    payload.nome = trimmed;
  }
  if ('raca_especie' in body && body.raca_especie !== undefined) {
    const trimmed = String(body.raca_especie).trim();
    if (!trimmed) return { payload, error: 'raca_especie não pode ser vazia' };
    payload.raca_especie = trimmed;
  }
  if ('classe' in body && body.classe !== undefined) {
    const trimmed = String(body.classe).trim();
    if (!trimmed) return { payload, error: 'classe não pode ser vazia' };
    payload.classe = trimmed;
  }

  if ('campanha_id' in body && body.campanha_id !== undefined) {
    const campId = String(body.campanha_id).trim();
    if (!isValidUuid(campId)) return { payload, error: 'campanha_id inválido' };
    payload.campanha_id = campId;
  }

  const optionalStrings = [
    'nome_jogador',
    'antecedente',
    'tendencia',
    'tracos_personalidade',
    'ideais',
    'ligacoes',
    'defeitos',
    'idiomas_proficiencias',
    'caracteristicas_habilidades',
  ] as const;

  for (const field of optionalStrings) {
    if (field in body && body[field] !== undefined) {
      payload[field] = optionalTrimmedString(body[field]);
    }
  }

  if ('nivel' in body && body.nivel !== undefined) {
    payload.nivel = parseBoundedNumber(body.nivel, 1, 20, 1);
  }
  for (const attr of ['forca', 'destreza', 'constituicao', 'inteligencia', 'sabedoria', 'carisma'] as const) {
    if (attr in body && body[attr] !== undefined) {
      payload[attr] = parseBoundedNumber(body[attr], 1, 30, 10);
    }
  }

  if ('xp' in body && body.xp !== undefined) payload.xp = parseBoundedNumber(body.xp, 0, null, 0);
  if ('inspiracao' in body && body.inspiracao !== undefined) {
    payload.inspiracao = parseBoundedNumber(body.inspiracao, 0, null, 0);
  }
  if ('pv_max' in body && body.pv_max !== undefined) payload.pv_max = parseBoundedNumber(body.pv_max, 1, null, 1);
  if ('pv_atual' in body && body.pv_atual !== undefined) {
    payload.pv_atual = parseBoundedNumber(body.pv_atual, 0, null, 0);
  }
  if ('pv_temporarios' in body && body.pv_temporarios !== undefined) {
    payload.pv_temporarios = parseBoundedNumber(body.pv_temporarios, 0, null, 0);
  }
  if ('ca' in body && body.ca !== undefined) payload.ca = parseBoundedNumber(body.ca, 1, null, 10);
  if ('deslocamento' in body && body.deslocamento !== undefined) {
    payload.deslocamento = parseBoundedNumber(body.deslocamento, 0, null, 30);
  }
  if ('dados_vida' in body && body.dados_vida !== undefined) {
    const dv = String(body.dados_vida ?? '').trim();
    if (dv) payload.dados_vida = dv;
  }

  if ('testes_morte' in body && body.testes_morte !== undefined) {
    payload.testes_morte = normalizeDeathSaves(body.testes_morte);
  }
  if ('proficiencias_tr' in body && Array.isArray(body.proficiencias_tr)) {
    payload.proficiencias_tr = body.proficiencias_tr;
  }
  if ('pericias_treinadas' in body && Array.isArray(body.pericias_treinadas)) {
    payload.pericias_treinadas = body.pericias_treinadas;
  }
  if ('ataques_magias' in body && Array.isArray(body.ataques_magias)) {
    payload.ataques_magias = body.ataques_magias;
  }
  if ('inventario' in body && Array.isArray(body.inventario)) {
    payload.inventario = body.inventario;
  }
  if ('moedas' in body && body.moedas !== undefined) {
    payload.moedas = normalizeCoins(body.moedas);
  }
  if ('aparencia' in body && body.aparencia !== undefined) {
    payload.aparencia = normalizeAppearance(body.aparencia);
  }
  if ('conjuracao' in body && body.conjuracao !== undefined) {
    payload.conjuracao = normalizeSpellcasting(body.conjuracao);
  }
  if ('espacos_magia' in body && body.espacos_magia !== undefined) {
    payload.espacos_magia = normalizeSpellSlots(body.espacos_magia);
  }
  if ('condicoes' in body && Array.isArray(body.condicoes)) {
    payload.condicoes = normalizeConditions(body.condicoes);
  }
  if ('exaustao' in body && body.exaustao !== undefined) {
    payload.exaustao = parseBoundedNumber(body.exaustao, 0, 6, 0);
  }

  return { payload };
}
