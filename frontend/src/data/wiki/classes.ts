export interface SubclassInfo {
  name: string;
  summary: string;
}

export interface ClassEntry {
  id: string;
  name: string;
  hitDie: string;
  primaryAbility: string;
  saves: string;
  summary: string;
  subclasses: SubclassInfo[];
}

export const CLASSES_DATA: ClassEntry[] = [
  {
    id: 'barbarian',
    name: 'Bárbaro',
    hitDie: 'd12',
    primaryAbility: 'FOR',
    saves: 'FOR e CON',
    summary: 'Combatente de linha de frente movido à Fúria, resistência física e ataques pesados.',
    subclasses: [
      { name: 'Caminho do Berserker', summary: 'Foco em ataques extras frenéticos e postura implacável.' },
      { name: 'Caminho do Guerreiro Totêmico', summary: 'Canaliza espíritos animais para defesa ou mobilidade.' },
    ],
  },
  {
    id: 'bard',
    name: 'Bardo',
    hitDie: 'd8',
    primaryAbility: 'CAR',
    saves: 'DES e CAR',
    summary: 'Conjurador versátil com Inspiração de Bardo, perícias amplas e suporte/controle.',
    subclasses: [
      { name: 'Colégio do Conhecimento', summary: 'Mais perícias, palavras de corte e magias extras.' },
      { name: 'Colégio da Bravura', summary: 'Combina música, inspiração em combate e armas/escudos.' },
    ],
  },
  {
    id: 'cleric',
    name: 'Clérigo',
    hitDie: 'd8',
    primaryAbility: 'SAB',
    saves: 'SAB e CAR',
    summary: 'Conjurador divino com cura, proteção, buffs e forte presença tática.',
    subclasses: [
      { name: 'Domínio da Vida', summary: 'Especialista em curas mais fortes e armaduras pesadas.' },
      { name: 'Domínio da Guerra', summary: 'Ataques com arma bônus e magias ofensivas/táticas.' },
    ],
  },
  {
    id: 'fighter',
    name: 'Guerreiro',
    hitDie: 'd10',
    primaryAbility: 'FOR ou DES',
    saves: 'FOR e CON',
    summary: 'Mestre marcial adaptável com Estilos de Luta, Retomar o Fôlego e Surto de Ação.',
    subclasses: [
      { name: 'Mestre de Batalha', summary: 'Usa manobras com dados de superioridade para controlar o campo.' },
      { name: 'Campeão', summary: 'Foco em margem de acerto crítico ampliada e atletismo.' },
    ],
  },
  {
    id: 'rogue',
    name: 'Ladino',
    hitDie: 'd8',
    primaryAbility: 'DES',
    saves: 'DES e INT',
    summary: 'Especialista em furtividade, perícias, evasão e Ataque Furtivo de alto dano pontual.',
    subclasses: [
      { name: 'Ladrão', summary: 'Agilidade urbana, uso rápido de itens e escalada.' },
      { name: 'Assassino', summary: 'Vantagem e críticos fortes contra alvos que ainda não agiram.' },
    ],
  },
  {
    id: 'wizard',
    name: 'Mago',
    hitDie: 'd6',
    primaryAbility: 'INT',
    saves: 'INT e SAB',
    summary: 'Estudioso arcano com o maior repertório de magias, rituais e controle de área.',
    subclasses: [
      { name: 'Escola de Evocação', summary: 'Magias de dano elementar com proteção aos aliados.' },
      { name: 'Escola de Abjuração', summary: 'Barreiras arcanas, dissipação e defesa mágica.' },
    ],
  },
];