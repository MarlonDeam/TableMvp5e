export interface CreationStep {
  step: number;
  title: string;
  details: string;
}

export const CREATION_STEPS: CreationStep[] = [
  {
    step: 1,
    title: 'Escolha Raça e Antecedente',
    details:
      'Defina sua origem, deslocamento, idiomas/traços iniciais e o antecedente que dá perícias e gancho de história.',
  },
  {
    step: 2,
    title: 'Defina Classe e Atributos',
    details:
      'Distribua Força, Destreza, Constituição, Inteligência, Sabedoria e Carisma e calcule os modificadores: floor((valor - 10) / 2).',
  },
  {
    step: 3,
    title: 'Calcule PV, CA, Iniciativa e Perícias',
    details:
      'PV no nível 1 = dado de vida máximo + mod. de Constituição. CA base sem armadura = 10 + mod. de Destreza. Proficiência no nível 1 = +2.',
  },
  {
    step: 4,
    title: 'Equipamento, Magias e Detalhes',
    details:
      'Adicione armas, armaduras, moedas, traços de personalidade, ideais, ligações, defeitos e magias (se for conjurador).',
  },
];