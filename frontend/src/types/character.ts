export interface CampaignOption {
  id: string;
  nome: string;
}

export interface AttackEntry {
  nome: string;
  bonus: string;
  dano_tipo: string;
}

export interface SpellEntry {
  nome: string;
  circulo: number;
  preparada: boolean;
}

export interface SpellSlotLevel {
  max: number;
  used: number;
}

export type RollMode = 'normal' | 'vantagem' | 'desvantagem';

export const CONDITIONS_5E = [
  'Concentrando',
  'Caído',
  'Envenenado',
  'Amedrontado',
  'Agarrado',
  'Cego',
  'Surdo',
  'Enfeitiçado',
  'Incapacitado',
  'Invisível',
  'Paralisado',
  'Petrificado',
  'Contido',
  'Atordoado',
  'Inconsciente',
] as const;

export interface Character {
  id: string;
  campanha_id: string;
  jogador_id: string;
  nome: string;
  nome_jogador: string | null;
  raca_especie: string;
  classe: string;
  nivel: number;
  pv_max: number;
  pv_atual: number;
  pv_temporarios: number;
  ca: number;
  exaustao?: number;
  acesso_restrito?: boolean;
  antecedente?: string | null;
  tendencia?: string | null;
  xp?: number;
  inspiracao?: number;
  forca?: number;
  destreza?: number;
  constituicao?: number;
  inteligencia?: number;
  sabedoria?: number;
  carisma?: number;
  deslocamento?: number;
  dados_vida?: string;
  testes_morte?: { sucessos: number; fracassos: number };
  proficiencias_tr?: string[];
  pericias_treinadas?: string[];
  tracos_personalidade?: string | null;
  ideais?: string | null;
  ligacoes?: string | null;
  defeitos?: string | null;
  idiomas_proficiencias?: string | null;
  caracteristicas_habilidades?: string | null;
  ataques_magias?: AttackEntry[];
  inventario?: string[];
  moedas?: { pc: number; pp: number; pe: number; po: number; pl: number };
  aparencia?: {
    idade: string;
    altura: string;
    peso: string;
    olhos: string;
    pele: string;
    cabelos: string;
    descricao: string;
    aliados: string;
    historia: string;
    outras_caracteristicas: string;
  };
  conjuracao?: {
    classe: string;
    habilidade: string;
    cd_tr: number | null;
    bonus_ataque: number | null;
    truques: string[];
    magias: SpellEntry[];
  };
  espacos_magia?: Record<string, SpellSlotLevel>;
  condicoes?: string[];
  modificadores?: {
    forca: number;
    destreza: number;
    constituicao: number;
    inteligencia: number;
    sabedoria: number;
    carisma: number;
  };
  bonus_proficiencia?: number;
  testes_resistencia?: Record<string, number>;
  pericias?: Record<string, number>;
  sabedoria_passiva?: number;
}

export const ABILITIES = [
  { key: 'forca', label: 'FORÇA', short: 'FOR' },
  { key: 'destreza', label: 'DESTREZA', short: 'DES' },
  { key: 'constituicao', label: 'CONSTITUIÇÃO', short: 'CON' },
  { key: 'inteligencia', label: 'INTELIGÊNCIA', short: 'INT' },
  { key: 'sabedoria', label: 'SABEDORIA', short: 'SAB' },
  { key: 'carisma', label: 'CARISMA', short: 'CAR' },
] as const;

export type AbilityKey = (typeof ABILITIES)[number]['key'];

export const SKILLS = [
  { id: 'acrobacia', label: 'Acrobacia', abil: 'DES' },
  { id: 'arcanismo', label: 'Arcanismo', abil: 'INT' },
  { id: 'atletismo', label: 'Atletismo', abil: 'FOR' },
  { id: 'atuacao', label: 'Atuação', abil: 'CAR' },
  { id: 'blefar', label: 'Blefar', abil: 'CAR' },
  { id: 'furtividade', label: 'Furtividade', abil: 'DES' },
  { id: 'historia', label: 'História', abil: 'INT' },
  { id: 'intimidacao', label: 'Intimidação', abil: 'CAR' },
  { id: 'intuicao', label: 'Intuição', abil: 'SAB' },
  { id: 'investigacao', label: 'Investigação', abil: 'INT' },
  { id: 'lidar_com_animais', label: 'Lidar com Animais', abil: 'SAB' },
  { id: 'medicina', label: 'Medicina', abil: 'SAB' },
  { id: 'natureza', label: 'Natureza', abil: 'INT' },
  { id: 'percepcao', label: 'Percepção', abil: 'SAB' },
  { id: 'persuasao', label: 'Persuasão', abil: 'CAR' },
  { id: 'prestidigitacao', label: 'Prestidigitação', abil: 'DES' },
  { id: 'religiao', label: 'Religião', abil: 'INT' },
  { id: 'sobrevivencia', label: 'Sobrevivência', abil: 'SAB' },
] as const;

export interface SheetDraft {
  campanha_id: string;
  nome: string;
  nomeJogador: string;
  racaEspecie: string;
  classe: string;
  nivel: number;
  antecedente: string;
  tendencia: string;
  xp: number;
  inspiracao: number;
  scores: Record<AbilityKey, number>;
  ca: number;
  deslocamento: number;
  pvMax: number;
  pvAtual: number;
  pvTemporarios: number;
  dadosVida: string;
  sucessosMorte: number;
  fracassosMorte: number;
  profTr: string[];
  profSkills: string[];
  ataques: AttackEntry[];
  equipamentoTexto: string;
  moedas: { pc: number; pp: number; pe: number; po: number; pl: number };
  idiomasProf: string;
  caracteristicasHab: string;
  tracos: string;
  ideais: string;
  ligacoes: string;
  defeitos: string;
  idade: string;
  altura: string;
  peso: string;
  olhos: string;
  pele: string;
  cabelos: string;
  aparenciaDesc: string;
  aliados: string;
  historia: string;
  outrasCarac: string;
  conjClasse: string;
  conjHabilidade: string;
  conjCdTr: string;
  conjBonusAtaque: string;
  truquesTexto: string;
  magias: SpellEntry[];
  espacosMagia: Record<string, SpellSlotLevel>;
  condicoes: string[];
  exaustao: number;
}

export interface RollBannerData {
  label: string;
  expressao: string;
  natural: number;
  total: number;
  values?: number[];
  mode?: RollMode;
  isCritSuccess?: boolean;
  isCritFail?: boolean;
}

export const TEMP_JOGADOR_ID = '22222222-2222-2222-2222-222222222222';
