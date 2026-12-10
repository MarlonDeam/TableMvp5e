import { TEMP_JOGADOR_ID, type AbilityKey, type Character, type SheetDraft } from '../types/character';

export function calcMod(score: number): number {
  return Math.floor((score - 10) / 2);
}

export function calcProf(level: number): number {
  return Math.floor((level - 1) / 4) + 2;
}

export function fmtMod(mod: number): string {
  return mod >= 0 ? `+${mod}` : `${mod}`;
}

export function parseBonusNum(raw: string): number {
  const match = raw.trim().match(/^[+-]?\d+/);
  return match ? Number(match[0]) : 0;
}

export function extractDamageExpr(raw: string): string {
  const match = raw.toLowerCase().match(/(\d*d\d+(?:\s*[+-]\s*\d+)?)/);
  return match ? match[1].replace(/\s+/g, '') : '';
}

export interface ClassPreset {
  hitDieNum: number;
  saves: AbilityKey[];
  spellAbility?: string;
}

export const CLASS_PRESETS: Record<string, ClassPreset> = {
  Bárbaro: { hitDieNum: 12, saves: ['forca', 'constituicao'] },
  Bardo: { hitDieNum: 8, saves: ['destreza', 'carisma'], spellAbility: 'CAR' },
  Bruxo: { hitDieNum: 8, saves: ['sabedoria', 'carisma'], spellAbility: 'CAR' },
  Clérigo: { hitDieNum: 8, saves: ['sabedoria', 'carisma'], spellAbility: 'SAB' },
  Druida: { hitDieNum: 8, saves: ['inteligencia', 'sabedoria'], spellAbility: 'SAB' },
  Feiticeiro: { hitDieNum: 6, saves: ['constituicao', 'carisma'], spellAbility: 'CAR' },
  Guerreiro: { hitDieNum: 10, saves: ['forca', 'constituicao'] },
  Ladino: { hitDieNum: 8, saves: ['destreza', 'inteligencia'] },
  Mago: { hitDieNum: 6, saves: ['inteligencia', 'sabedoria'], spellAbility: 'INT' },
  Monge: { hitDieNum: 8, saves: ['forca', 'destreza'] },
  Paladino: { hitDieNum: 10, saves: ['sabedoria', 'carisma'], spellAbility: 'CAR' },
  Patrulheiro: { hitDieNum: 10, saves: ['forca', 'destreza'], spellAbility: 'SAB' },
};

export function applyClassPresetToDraft(draft: SheetDraft, className: string): SheetDraft {
  const preset = CLASS_PRESETS[className];
  if (!preset) return { ...draft, classe: className };

  const conMod = calcMod(draft.scores.constituicao);
  const lvl = Math.max(1, draft.nivel);
  const suggestedHp = Math.max(1, preset.hitDieNum + conMod + (lvl - 1) * (Math.floor(preset.hitDieNum / 2) + 1 + conMod));

  return {
    ...draft,
    classe: className,
    dadosVida: `${lvl}d${preset.hitDieNum}`,
    profTr: [...preset.saves],
    pvMax: suggestedHp,
    pvAtual: suggestedHp,
    conjClasse: preset.spellAbility ? className : draft.conjClasse,
    conjHabilidade: preset.spellAbility ?? draft.conjHabilidade,
  };
}

export function createEmptyDraft(campaignId: string): SheetDraft {
  return {
    campanha_id: campaignId,
    nome: '',
    nomeJogador: '',
    racaEspecie: '',
    classe: '',
    nivel: 1,
    antecedente: '',
    tendencia: '',
    xp: 0,
    inspiracao: 0,
    scores: {
      forca: 10,
      destreza: 10,
      constituicao: 10,
      inteligencia: 10,
      sabedoria: 10,
      carisma: 10,
    },
    ca: 10,
    deslocamento: 30,
    pvMax: 10,
    pvAtual: 10,
    pvTemporarios: 0,
    dadosVida: '1d8',
    sucessosMorte: 0,
    fracassosMorte: 0,
    profTr: [],
    profSkills: [],
    ataques: [{ nome: '', bonus: '', dano_tipo: '' }],
    equipamentoTexto: '',
    moedas: { pc: 0, pp: 0, pe: 0, po: 0, pl: 0 },
    idiomasProf: '',
    caracteristicasHab: '',
    tracos: '',
    ideais: '',
    ligacoes: '',
    defeitos: '',
    idade: '',
    altura: '',
    peso: '',
    olhos: '',
    pele: '',
    cabelos: '',
    aparenciaDesc: '',
    aliados: '',
    historia: '',
    outrasCarac: '',
    conjClasse: '',
    conjHabilidade: '',
    conjCdTr: '',
    conjBonusAtaque: '',
    truquesTexto: '',
    magias: [{ nome: '', circulo: 1, preparada: false }],
    espacosMagia: {},
    condicoes: [],
    exaustao: 0,
  };
}

export function characterToDraft(ch: Character): SheetDraft {
  return {
    campanha_id: ch.campanha_id,
    nome: ch.nome,
    nomeJogador: ch.nome_jogador ?? '',
    racaEspecie: ch.raca_especie,
    classe: ch.classe,
    nivel: ch.nivel,
    antecedente: ch.antecedente ?? '',
    tendencia: ch.tendencia ?? '',
    xp: ch.xp ?? 0,
    inspiracao: Number(ch.inspiracao) || 0,
    scores: {
      forca: ch.forca ?? 10,
      destreza: ch.destreza ?? 10,
      constituicao: ch.constituicao ?? 10,
      inteligencia: ch.inteligencia ?? 10,
      sabedoria: ch.sabedoria ?? 10,
      carisma: ch.carisma ?? 10,
    },
    ca: ch.ca,
    deslocamento: ch.deslocamento ?? 30,
    pvMax: ch.pv_max,
    pvAtual: ch.pv_atual,
    pvTemporarios: ch.pv_temporarios ?? 0,
    dadosVida: ch.dados_vida ?? `${ch.nivel}d8`,
    sucessosMorte: ch.testes_morte?.sucessos ?? 0,
    fracassosMorte: ch.testes_morte?.fracassos ?? 0,
    profTr: ch.proficiencias_tr ?? [],
    profSkills: ch.pericias_treinadas ?? [],
    ataques:
      ch.ataques_magias && ch.ataques_magias.length > 0
        ? ch.ataques_magias
        : [{ nome: '', bonus: '', dano_tipo: '' }],
    equipamentoTexto: (ch.inventario ?? []).join('\n'),
    moedas: ch.moedas ?? { pc: 0, pp: 0, pe: 0, po: 0, pl: 0 },
    idiomasProf: ch.idiomas_proficiencias ?? '',
    caracteristicasHab: ch.caracteristicas_habilidades ?? '',
    tracos: ch.tracos_personalidade ?? '',
    ideais: ch.ideais ?? '',
    ligacoes: ch.ligacoes ?? '',
    defeitos: ch.defeitos ?? '',
    idade: ch.aparencia?.idade ?? '',
    altura: ch.aparencia?.altura ?? '',
    peso: ch.aparencia?.peso ?? '',
    olhos: ch.aparencia?.olhos ?? '',
    pele: ch.aparencia?.pele ?? '',
    cabelos: ch.aparencia?.cabelos ?? '',
    aparenciaDesc: ch.aparencia?.descricao ?? '',
    aliados: ch.aparencia?.aliados ?? '',
    historia: ch.aparencia?.historia ?? '',
    outrasCarac: ch.aparencia?.outras_caracteristicas ?? '',
    conjClasse: ch.conjuracao?.classe ?? '',
    conjHabilidade: ch.conjuracao?.habilidade ?? '',
    conjCdTr: ch.conjuracao?.cd_tr != null ? String(ch.conjuracao.cd_tr) : '',
    conjBonusAtaque:
      ch.conjuracao?.bonus_ataque != null ? String(ch.conjuracao.bonus_ataque) : '',
    truquesTexto: (ch.conjuracao?.truques ?? []).join(', '),
    magias:
      ch.conjuracao?.magias && ch.conjuracao.magias.length > 0
        ? ch.conjuracao.magias
        : [{ nome: '', circulo: 1, preparada: false }],
    espacosMagia: ch.espacos_magia ?? {},
    condicoes: ch.condicoes ?? [],
    exaustao: ch.exaustao ?? 0,
  };
}

export function draftToBody(d: SheetDraft, jogadorId = TEMP_JOGADOR_ID) {
  const cleanAttacks = d.ataques.filter(
    (a) => a.nome.trim() || a.bonus.trim() || a.dano_tipo.trim()
  );
  const cleanSpells = d.magias.filter((m) => m.nome.trim());
  const itemsList = d.equipamentoTexto
    .split(/\n|,/)
    .map((s) => s.trim())
    .filter(Boolean);
  const cantripsList = d.truquesTexto
    .split(/\n|,/)
    .map((s) => s.trim())
    .filter(Boolean);

  return {
    campanha_id: d.campanha_id,
    jogador_id: jogadorId,
    nome: d.nome.trim(),
    nome_jogador: d.nomeJogador.trim() || undefined,
    raca_especie: d.racaEspecie.trim(),
    classe: d.classe.trim(),
    nivel: d.nivel,
    antecedente: d.antecedente.trim() || undefined,
    tendencia: d.tendencia.trim() || undefined,
    xp: d.xp,
    inspiracao: d.inspiracao,
    forca: d.scores.forca,
    destreza: d.scores.destreza,
    constituicao: d.scores.constituicao,
    inteligencia: d.scores.inteligencia,
    sabedoria: d.scores.sabedoria,
    carisma: d.scores.carisma,
    ca: d.ca,
    deslocamento: d.deslocamento,
    pv_max: d.pvMax,
    pv_atual: d.pvAtual,
    pv_temporarios: d.pvTemporarios,
    dados_vida: d.dadosVida.trim() || `${d.nivel}d8`,
    testes_morte: { sucessos: d.sucessosMorte, fracassos: d.fracassosMorte },
    proficiencias_tr: d.profTr,
    pericias_treinadas: d.profSkills,
    ataques_magias: cleanAttacks,
    inventario: itemsList,
    moedas: d.moedas,
    idiomas_proficiencias: d.idiomasProf.trim() || undefined,
    caracteristicas_habilidades: d.caracteristicasHab.trim() || undefined,
    tracos_personalidade: d.tracos.trim() || undefined,
    ideais: d.ideais.trim() || undefined,
    ligacoes: d.ligacoes.trim() || undefined,
    defeitos: d.defeitos.trim() || undefined,
    aparencia: {
      idade: d.idade.trim(),
      altura: d.altura.trim(),
      peso: d.peso.trim(),
      olhos: d.olhos.trim(),
      pele: d.pele.trim(),
      cabelos: d.cabelos.trim(),
      descricao: d.aparenciaDesc.trim(),
      aliados: d.aliados.trim(),
      historia: d.historia.trim(),
      outras_caracteristicas: d.outrasCarac.trim(),
    },
    conjuracao: {
      classe: d.conjClasse.trim(),
      habilidade: d.conjHabilidade.trim(),
      cd_tr: d.conjCdTr.trim() ? Number(d.conjCdTr) : null,
      bonus_ataque: d.conjBonusAtaque.trim() ? Number(d.conjBonusAtaque) : null,
      truques: cantripsList,
      magias: cleanSpells,
    },
    espacos_magia: d.espacosMagia,
    condicoes: d.condicoes,
    exaustao: d.exaustao,
  };
}
