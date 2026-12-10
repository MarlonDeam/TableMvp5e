export interface FeatEntry {
  id: string;
  name: string;
  prerequisite?: string;
  summary: string;
}

export const FEAT_OVERVIEW = {
  title: 'O que é um Talento?',
  description:
    'No D&D 5e, um Talento representa uma capacitação avançada ou especialidade do personagem que você pode escolher no lugar de um Aumento no Valor de Atributo (AVA). Eles adicionam novas ações, bônus situacionais, proficiências ou interações com combate e magia.',
};

export const FEATS_DATA: FeatEntry[] = [
  {
    id: 'actor',
    name: 'Ator',
    summary: 'Vantagem em testes de Enganação e Atuação ao tentar se passar por outra pessoa e capacidade de imitar vozes ou sons.',
  },
  {
    id: 'alert',
    name: 'Alerta',
    summary: '+5 na Iniciativa, não pode ser surpreendido enquanto consciente e atacantes não ganham vantagem por estarem ocultos.',
  },
  {
    id: 'athlete',
    name: 'Atleta',
    summary: 'Levantar-se do chão custa apenas 1,5 m (5 pés) de deslocamento, escalar não exige custo extra de movimento e saltos em distância/altura exigem só 3 m de corrida.',
  },
  {
    id: 'charger',
    name: 'Investida',
    summary: 'Ao usar a ação de Disparada, pode fazer um ataque corpo a corpo ou empurrar como ação bônus com bônus de dano ou deslocamento.',
  },
  {
    id: 'crossbow-expert',
    name: 'Especialista em Besta',
    summary: 'Ignora a propriedade recarga de bestas com as quais seja proficiente, não sofre desvantagem à queima-roupa com bestas e pode atacar com besta de mão como ação bônus.',
  },
  {
    id: 'defensive-duelist',
    name: 'Duelista Defensivo',
    prerequisite: 'DES 13+',
    summary: 'Quando empunha uma arma de acuidade com a qual tem proficiência e é atingido corpo a corpo, usa reação para somar o bônus de proficiência à CA contra aquele ataque.',
  },
  {
    id: 'dual-wielder',
    name: 'Dualidade',
    summary: '+1 na CA ao empunhar uma arma corpo a corpo em cada mão, permite lutar com duas armas não leves e sacar/guardar duas armas de uma vez.',
  },
  {
    id: 'dungeon-delver',
    name: 'Explorador de Masmorras',
    summary: 'Vantagem em testes de Percepção e Investigação para notar portas secretas e armadilhas, resistência a dano de armadilhas e testes mais rápidos.',
  },
  {
    id: 'durable',
    name: 'Durável',
    prerequisite: 'CON 13+',
    summary: '+1 em Constituição e, ao gastar um Dado de Vida para recuperar PV, o mínimo recuperado é o dobro do seu modificador de Constituição (mínimo 2).',
  },
  {
    id: 'elemental-adept',
    name: 'Adepto Elemental',
    prerequisite: 'Capacidade de conjurar pelo menos 1 magia',
    summary: 'Escolha um tipo de dano elemental (ácido, frio, fogo, raio ou trovão): suas magias ignoram resistência àquele tipo e qualquer 1 rolado no dado de dano conta como 2.',
  },
  {
    id: 'grappler',
    name: 'Agarrador',
    prerequisite: 'FOR 13+',
    summary: 'Vantagem em jogadas de ataque contra criaturas agarradas por você e possibilidade de imobilizar o alvo agarrado (com restrição a ambos).',
  },
  {
    id: 'great-weapon-master',
    name: 'Mestre em Armas Grandes',
    summary: 'Ao acertar um acerto crítico ou reduzir uma criatura a 0 PV com arma corpo a corpo, faz um ataque corpo a corpo como ação bônus; também permite -5 no ataque para +10 no dano com armas pesadas.',
  },
  {
    id: 'healer',
    name: 'Curandeiro',
    summary: 'Ao usar um kit de primeiros socorros para estabilizar alguém, a criatura recupera 1 PV; com uma ação, cura 1d6 + 4 + número de Dados de Vida da criatura (1x por descanso curto/longo).',
  },
  {
    id: 'heavily-armored',
    name: 'Especialista em Armaduras Pesadas',
    prerequisite: 'Proficiência com armaduras médias',
    summary: '+1 em Força e proficiência com armaduras pesadas.',
  },
  {
    id: 'heavy-armor-master',
    name: 'Mestre em Armaduras Pesadas',
    prerequisite: 'Proficiência com armaduras pesadas',
    summary: '+1 em Força e redução de 3 de dano de ataques não mágicos de concussão, cortante ou perfurante ao vestir armadura pesada.',
  },
  {
    id: 'inspiring-leader',
    name: 'Líder Inspirador',
    prerequisite: 'CAR 13+',
    summary: 'Durante um descanso curto, você pode discursar por 10 minutos para conceder a até 6 criaturas pontos de vida temporários iguais ao seu nível + modificador de Carisma.',
  },
  {
    id: 'keen-mind',
    name: 'Mente Aguçada',
    prerequisite: 'INT 13+',
    summary: '+1 em Inteligência, sempre sabe para qual lado é o norte, quantas horas faltam para o nascer/pôr do sol e lembra com precisão do que viu ou ouviu no último mês.',
  },
  {
    id: 'light-armor-master',
    name: 'Mestre em Armaduras Leves',
    summary: '+1 em Destreza ou Constituição (conforme edição da mesa) e proficiência com armaduras leves.',
  },
  {
    id: 'linguist',
    name: 'Poliglota',
    prerequisite: 'INT 13+',
    summary: '+1 em Inteligência, aprende 3 idiomas adicionais e cria cifras/códigos simples difíceis de decifrar.',
  },
  {
    id: 'lucky',
    name: 'Sortudo',
    summary: 'Recebe 3 pontos de sorte por descanso longo para rolar novamente jogadas de ataque, testes de habilidade ou resistências (ou impor desvantagem em ataques contra você).',
  },
  {
    id: 'mage-slayer',
    name: 'Assassino de Magos',
    summary: 'Pode usar reação para fazer um ataque corpo a corpo contra conjurador adjacente que lançar magia, impõe desvantagem em testes de concentração ao acertar e tem vantagem em TR contra magias de alvos adjacentes.',
  },
  {
    id: 'magic-initiate',
    name: 'Iniciado em Magia',
    summary: 'Aprende 2 truques e 1 magia de 1º círculo de uma lista escolhida (bardo, bruxo, clérigo, druida, feiticeiro ou mago), podendo conjurar a magia de 1º círculo 1 vez por descanso longo.',
  },
  {
    id: 'martial-adept',
    name: 'Adepto Marcial',
    summary: 'Aprende 2 manobras de Mestre de Batalha e ganha 1 dado de superioridade (d6) recuperado em descanso curto ou longo.',
  },
  {
    id: 'medium-armor-master',
    name: 'Mestre em Armaduras Médias',
    prerequisite: 'Proficiência com armaduras médias',
    summary: 'Adicionar até +3 de Destreza na CA com armadura média (em vez de +2) e não sofrer desvantagem em Furtividade por usar armadura média.',
  },
  {
    id: 'mobile',
    name: 'Mobilidade',
    summary: '+3 m (10 pés) de deslocamento, Disparada ignora terreno difícil e ataques corpo a corpo que você faz não provocam ataques de oportunidade daquele alvo no turno.',
  },
  {
    id: 'moderately-armored',
    name: 'Especialista em Armaduras Médias',
    prerequisite: 'Proficiência com armaduras leves',
    summary: '+1 em Força ou Destreza e proficiência com armaduras médias e escudos.',
  },
  {
    id: 'mounted-combatant',
    name: 'Combatente Montado',
    summary: 'Vantagem em ataques corpo a corpo contra criaturas não montadas menores que sua montaria, pode redirecionar ataques contra a montaria para si e sua montaria tem Evasão.',
  },
  {
    id: 'observant',
    name: 'Observador',
    summary: '+1 em Inteligência ou Sabedoria, lê lábios em idiomas que compreende e ganha +5 em Percepção Passiva e Investigação Passiva.',
  },
  {
    id: 'polearm-master',
    name: 'Mestre de Armas de Haste',
    summary: 'Com alabarda, glaive, lança longa ou bordão, pode fazer um ataque bônus com a extremidade oposta (1d4) e criaturas que entram no seu alcance provocam ataque de oportunidade.',
  },
  {
    id: 'resilient',
    name: 'Resiliente',
    summary: '+1 em um atributo escolhido e passa a ter proficiência nos testes de resistência desse atributo.',
  },
  {
    id: 'ritual-caster',
    name: 'Conjurador Ritualístico',
    prerequisite: 'INT ou SAB 13+',
    summary: 'Adquire um livro de rituais com duas magias de ritual de 1º círculo e pode copiar outras magias de ritual para o livro.',
  },
  {
    id: 'savage-attacker',
    name: 'Atacante Selvagem',
    summary: 'Uma vez por turno, ao rolar o dano de um ataque com arma corpo a corpo, pode rolar os dados de dano novamente e usar qualquer um dos dois resultados.',
  },
  {
    id: 'sentinel',
    name: 'Sentinela',
    summary: 'Acertos em ataques de oportunidade reduzem o deslocamento do alvo a 0 no turno, criaturas provocam ataque de oportunidade mesmo ao Desengajar e você pode atacar com reação quando um alvo próximo ataca outro aliado.',
  },
  {
    id: 'sharpshooter',
    name: 'Atirador de Elite',
    summary: 'Ataques à distância não sofrem desvantagem por longo alcance, ignoram meia cobertura e três quartos de cobertura, e permitem -5 no ataque para +10 no dano.',
  },
  {
    id: 'shield-master',
    name: 'Mestre de Escudos',
    summary: 'Se fizer a ação de Ataque, pode usar ação bônus para tentar empurrar com o escudo; pode somar bônus do escudo em TR de Destreza contra efeitos que afetem só você e usar reação para anular ou reduzir dano em TR de DES bem-sucedido.',
  },
  {
    id: 'skilled',
    name: 'Especialista',
    summary: 'Adquire proficiência em qualquer combinação de 3 perícias ou ferramentas à sua escolha.',
  },
  {
    id: 'skulker',
    name: 'Sorrateiro',
    prerequisite: 'DES 13+',
    summary: 'Pode tentar se esconder mesmo quando estiver apenas levemente obscurecido, errar um ataque à distância escondido não revela sua posição e penumbra não impõe desvantagem em Percepção visual.',
  },
  {
    id: 'spell-sniper',
    name: 'Atirador Arcano',
    prerequisite: 'Capacidade de conjurar pelo menos 1 magia',
    summary: 'Dobra o alcance de magias que exijam jogada de ataque, ignora meia e três quartos de cobertura e aprende 1 truque de ataque mágico.',
  },
  {
    id: 'tavern-brawler',
    name: 'Brigão de Taverna',
    summary: '+1 em Força ou Constituição, dano de ataque desarmado e armas improvisadas vira 1d4 e você pode tentar agarrar como ação bônus após acertar um ataque desarmado ou com arma improvisada.',
  },
  {
    id: 'tough',
    name: 'Robusto',
    summary: 'Seu máximo de Pontos de Vida aumenta em 2 para cada nível de personagem que você possui (e aumenta em +2 a cada nível ganho).',
  },
  {
    id: 'war-caster',
    name: 'Conjurador de Guerra',
    prerequisite: 'Capacidade de conjurar pelo menos 1 magia',
    summary: 'Vantagem em testes de Constituição para manter concentração em magias, pode realizar componentes somáticos mesmo com armas/escudos nas mãos e pode lançar uma magia de 1 ação como reação em vez de ataque de oportunidade.',
  },
  {
    id: 'weapon-master',
    name: 'Mestre de Armas',
    summary: '+1 em Força ou Destreza e proficiência com 4 armas simples ou marciais à sua escolha.',
  },
];