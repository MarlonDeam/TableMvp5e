export type RaceCategory =
  | 'Common'
  | 'Exotic'
  | 'Monstrous'
  | 'Setting Specific'
  | 'Custom'
  | 'Unearthed Arcana';

export interface RaceEntry {
  id: string;
  name: string;
  category: RaceCategory;
  summary: string;
}

export const RACES_DATA: RaceEntry[] = [
  // Common
  {
    id: 'dragonborn',
    name: 'Dragonborn (Draconato)',
    category: 'Common',
    summary: 'Descendentes orgulhosos de dragões com arma de sopro elemental, resistência a dano e presença marcante.',
  },
  {
    id: 'dwarf',
    name: 'Dwarf (Anão)',
    category: 'Common',
    summary: 'Resistentes e tradicionais, com visão no escuro, resistência a veneno e afinidade com pedra e ofícios.',
  },
  {
    id: 'elf',
    name: 'Elf (Elfo)',
    category: 'Common',
    summary: 'Ágeis e longevos, possuem sentidos aguçados, imunidade a sono mágico e transe em vez de dormir.',
  },
  {
    id: 'gnome',
    name: 'Gnome (Gnomo)',
    category: 'Common',
    summary: 'Pequenos, curiosos e inventivos, com forte resistência mental contra magias e aptidão arcana/técnica.',
  },
  {
    id: 'half-elf',
    name: 'Half-Elf (Meio-Elfo)',
    category: 'Common',
    summary: 'Versáteis e sociais, combinam traços élficos e humanos com perícias extras e boa adaptação.',
  },
  {
    id: 'half-orc',
    name: 'Half-Orc (Meio-Orc)',
    category: 'Common',
    summary: 'Ferozes e tenazes em combate, com resistência implacável ao cair a 0 PV e ataques críticos mais pesados.',
  },
  {
    id: 'halfling',
    name: 'Halfling (Pequenino)',
    category: 'Common',
    summary: 'Sortudos e ágeis, conseguem repetir 1s naturais e mover-se pelo espaço de criaturas maiores.',
  },
  {
    id: 'human',
    name: 'Human (Humano)',
    category: 'Common',
    summary: 'Adaptáveis e ambiciosos, destacam-se pela versatilidade em qualquer classe, antecedente ou estilo de jogo.',
  },
  {
    id: 'tiefling',
    name: 'Tiefling',
    category: 'Common',
    summary: 'Marcados por herança infernal, contam com resistência a fogo, visão no escuro e magia inata.',
  },

  // Exotic
  {
    id: 'aarakocra',
    name: 'Aarakocra',
    category: 'Exotic',
    summary: 'Humanoides aviários ligados ao plano do ar, com deslocamento de voo natural e ataques de garra.',
  },
  {
    id: 'aasimar',
    name: 'Aasimar',
    category: 'Exotic',
    summary: 'Portadores de centelha celestial, com cura por toque, resistência a dano e manifestações radiantes/necroticas.',
  },
  {
    id: 'changeling',
    name: 'Changeling (Metamorfo)',
    category: 'Exotic',
    summary: 'Mestres da mudança de aparência e identidade, capazes de assumir diferentes formas humanoides com facilidade.',
  },
  {
    id: 'deep-gnome',
    name: 'Deep Gnome (Svirfneblin)',
    category: 'Exotic',
    summary: 'Gnomos das profundezas furtivos e discretos, adaptados ao subterrâneo com camuflagem e magia.',
  },
  {
    id: 'duergar',
    name: 'Duergar',
    category: 'Exotic',
    summary: 'Anões do subterrâneo endurecidos pelas sombras, com magia de aumento/invisibilidade e resistência mental.',
  },
  {
    id: 'eladrin',
    name: 'Eladrin',
    category: 'Exotic',
    summary: 'Elfos feéricos ligados às estações do ano, com teleporte feérico e efeitos sazonais.',
  },
  {
    id: 'fairy',
    name: 'Fairy (Fada)',
    category: 'Exotic',
    summary: 'Criaturas feéricas diminutas ou leves com asas, voo e magias de natureza feérica.',
  },
  {
    id: 'firbolg',
    name: 'Firbolg',
    category: 'Exotic',
    summary: 'Guardiões pacíficos das florestas ligados à natureza, com ocultação rápida e fala com animais/plantas.',
  },
  {
    id: 'genasi-air',
    name: 'Genasi (Air)',
    category: 'Exotic',
    summary: 'Descendentes de gênios do ar, leves e velozes, sem necessidade de respirar e com afinidade a ventos.',
  },
  {
    id: 'genasi-earth',
    name: 'Genasi (Earth)',
    category: 'Exotic',
    summary: 'Descendentes de gênios da terra, firmes e resistentes, com caminhada em terreno difícil de pedra/terra.',
  },
  {
    id: 'genasi-fire',
    name: 'Genasi (Fire)',
    category: 'Exotic',
    summary: 'Descendentes de gênios do fogo, com resistência ígnea e truques/magias ligados a chamas.',
  },
  {
    id: 'genasi-water',
    name: 'Genasi (Water)',
    category: 'Exotic',
    summary: 'Descendentes de gênios da água, adaptados a ambientes aquáticos com natação e magia de água.',
  },
  {
    id: 'githyanki',
    name: 'Githyanki',
    category: 'Exotic',
    summary: 'Guerreiros astrais disciplinados e agressivos, com habilidades psiônicas e domínio marcial.',
  },
  {
    id: 'githzerai',
    name: 'Githzerai',
    category: 'Exotic',
    summary: 'Monásticos e focados na mente, usam energia psiônica e disciplina para defesa e mobilidade.',
  },
  {
    id: 'goliath',
    name: 'Goliath',
    category: 'Exotic',
    summary: 'Gigantes das montanhas voltados a feitos físicos, com capacidade de carga ampliada e redução de dano.',
  },
  {
    id: 'harengon',
    name: 'Harengon',
    category: 'Exotic',
    summary: 'Humanoides leporinos ágeis e alertas, com saltos longos e bônus de iniciativa.',
  },
  {
    id: 'kenku',
    name: 'Kenku',
    category: 'Exotic',
    summary: 'Humanoides corvídeos astutos e imitadores, excelentes em falsificação, furtividade e reprodução de sons.',
  },
  {
    id: 'locathah',
    name: 'Locathah',
    category: 'Exotic',
    summary: 'Povo aquático de escamas ágil na água e resistente à exaustão em ambientes secos.',
  },
  {
    id: 'owlin',
    name: 'Owlin',
    category: 'Exotic',
    summary: 'Descendentes de corujas silenciosos, com visão no escuro, voo discreto e bônus em Furtividade.',
  },
  {
    id: 'satyr',
    name: 'Satyr (Sátiro)',
    category: 'Exotic',
    summary: 'Espíritos feéricos alegres e saltadores, com resistência mágica e mobilidade acrobática.',
  },
  {
    id: 'sea-elf',
    name: 'Sea Elf (Elfo do Mar)',
    category: 'Exotic',
    summary: 'Elfos adaptados aos oceanos, com natação, respiração aquática e comunicação com criaturas marinhas.',
  },
  {
    id: 'shadar-kai',
    name: 'Shadar-Kai',
    category: 'Exotic',
    summary: 'Elfos ligados às Sombras (Shadowfell), com resistência necrótica e passo sombrio com resistência a dano.',
  },
  {
    id: 'tabaxi',
    name: 'Tabaxi',
    category: 'Exotic',
    summary: 'Felinos humanoides curiosos e velozes, com explosões rápidas de movimento e garras.',
  },
  {
    id: 'tortle',
    name: 'Tortle',
    category: 'Exotic',
    summary: 'Humanoides quelônios com carapaça natural que fornece CA base alta e capacidade de recolher-se.',
  },
  {
    id: 'triton',
    name: 'Triton',
    category: 'Exotic',
    summary: 'Guardiões das profundezas marinhas, com domínio aquático, resistência ao frio e magia marítima.',
  },
  {
    id: 'verdan',
    name: 'Verdan',
    category: 'Exotic',
    summary: 'Criaturas de mutação feérica adaptáveis que crescem e mudam traços com o avanço de nível.',
  },

  // Monstrous
  {
    id: 'bugbear',
    name: 'Bugbear',
    category: 'Monstrous',
    summary: 'Goblinoides grandes e sorrateiros, com alcance corpo a corpo estendido e dano extra em surpresa.',
  },
  {
    id: 'centaur',
    name: 'Centaur (Centauro)',
    category: 'Monstrous',
    summary: 'Corpo equino e tronco humanoide, com alto deslocamento terrestre e investidas poderosas.',
  },
  {
    id: 'goblin',
    name: 'Goblin',
    category: 'Monstrous',
    summary: 'Pequenos, espertos e evasivos, com ações bônus para Desengajar ou Esconder-se.',
  },
  {
    id: 'grung',
    name: 'Grung',
    category: 'Monstrous',
    summary: 'Anfíbios coloridos com secreções tóxicas e grande capacidade de salto.',
  },
  {
    id: 'hobgoblin',
    name: 'Hobgoblin',
    category: 'Monstrous',
    summary: 'Goblinoides disciplinados e táticos, voltados a coordenação de grupo e combate em formação.',
  },
  {
    id: 'kobold',
    name: 'Kobold',
    category: 'Monstrous',
    summary: 'Draconianos pequenos e engenhosos, com táticas de matilha para gerar vantagem em grupo.',
  },
  {
    id: 'lizardfolk',
    name: 'Lizardfolk (Homem-Lagarto)',
    category: 'Monstrous',
    summary: 'Répteis pragmáticos com mordida natural, pele escamosa e criação de itens simples a partir de ossos/restos.',
  },
  {
    id: 'minotaur',
    name: 'Minotaur (Minotauro)',
    category: 'Monstrous',
    summary: 'Força bruta com chifres, ataques de investida com chifres e excelente senso de direção.',
  },
  {
    id: 'orc',
    name: 'Orc',
    category: 'Monstrous',
    summary: 'Combatentes vigorosos e decididos, com deslocamento avançado em direção a inimigos e resistência.',
  },
  {
    id: 'shifter',
    name: 'Shifter (Transmorfo)',
    category: 'Monstrous',
    summary: 'Descendentes de licantropos que ativam traços bestiais temporários (agilidade, fúria ou resistência).',
  },
  {
    id: 'yuan-ti',
    name: 'Yuan-Ti',
    category: 'Monstrous',
    summary: 'Linhagem ofídica astuta e fria, com resistência mágica e afinidade a venenos e magia.',
  },

  // Setting Specific
  {
    id: 'setting-dragonlance',
    name: 'Dragonlance (Cenário)',
    category: 'Setting Specific',
    summary: 'Opções de linhagem ligadas a Krynn (como Kenders e variantes do cenário de Dragonlance).',
  },
  {
    id: 'setting-eberron',
    name: 'Eberron (Cenário)',
    category: 'Setting Specific',
    summary: 'Linhagens e marcas de Eberron, como Warforged, Changelings, Shifters e Kalashtar.',
  },
  {
    id: 'setting-plane-shift',
    name: 'Plane Shift (Cenário)',
    category: 'Setting Specific',
    summary: 'Raças adaptadas de mundos de Magic: The Gathering (como Ixalan, Amonkhet, Zendikar e Innistrad).',
  },
  {
    id: 'setting-ravenloft',
    name: 'Ravenloft (Cenário)',
    category: 'Setting Specific',
    summary: 'Linhagens de horror gótico dos Domínios do Medo, como Dhampir, Hexblood e Reborn.',
  },
  {
    id: 'setting-ravnica',
    name: 'Ravnica (Cenário)',
    category: 'Setting Specific',
    summary: 'Opções de personagens alinhadas às guildas e planos de Ravnica.',
  },
  {
    id: 'setting-spelljammer',
    name: 'Spelljammer (Cenário)',
    category: 'Setting Specific',
    summary: 'Linhagens do Espaço Selvagem e Mar Astral, como Astral Elf, Autognome, Giff, Hadozee, Plasmoid e Thri-kreen.',
  },
  {
    id: 'setting-theros',
    name: 'Theros (Cenário)',
    category: 'Setting Specific',
    summary: 'Linhagens ligadas aos deuses e mitologia de Theros, como Leonin e Satyr.',
  },

  // Custom
  {
    id: 'custom-lineage',
    name: 'Custom Lineage (Linhagem Personalizada)',
    category: 'Custom',
    summary: 'Permite criar uma origem própria no 5e escolhendo tamanho, bônus de atributo inicial, 1 talento e 1 perícia ou idioma.',
  },

  // Unearthed Arcana
  {
    id: 'unearthed-arcana',
    name: 'Unearthed Arcana (Playtest)',
    category: 'Unearthed Arcana',
    summary: 'Material experimental de playtest da Wizards of the Coast — sujeito a aprovação do Mestre antes de usar na mesa.',
  },
];