import type { Hero, ScenarioKey } from '../types/rpg';

export interface ExclusiveApproach {
  label: string;
  actionText: string;
}

const SCENARIO_URGENCIES: Partial<Record<ScenarioKey, string>> = {
  general:
    'Um mensageiro ferido tomba junto ao marco da Ponte Velha e estende um despacho lacrado em cera negra: *"Não deixe os cavaleiros da Torre alcançarem a capital antes do pôr do sol!"* Pegadas frescas e manchas de sangue seguem em direção às ruínas.',
  tavern:
    'As portas da Taverna da Névoa Rubra batem com a tempestade. Um estranho moribundo sussurra seu nome, entrega uma chave de ferro frio e murmura antes de desmaiar: *"Eles já trancaram a saída dos fundos."*',
  port:
    'O sino do cais toca alarme de embarque forçado. Um contrabandista ensanguentado puxa seu manto: *"O navio do Capitão zarpa na maré cheia com o relicário roubado — temos poucos minutos."*',
  citadel:
    'O último selo de luz acima dos portões se parte com um estalo grave. Vozes antigas ressoam no mármore frio: alguém está despertando o coração sombrio da Cidadela.',
  catacombs:
    'As tochas azuis acendem sozinhas ao longo da cripta. Uma coroa partida range no altar e o eco de ossos se erguendo avança pelos corredores estreitos.',
  dragon:
    'O calor sulfuroso faz as pedras tremerem. Um tremor distante sopra cinzas pela garganta da montanha — Ignis acabou de perceber sua presença.',
  eclipse:
    'O céu racha em silêncio absoluto. Estrelas se apagam uma a uma sobre o Abismo do Eclipse enquanto o último guardião aguarda sua decisão final.',
};

export function buildReactiveOpening(
  scenarioKey: ScenarioKey,
  baseOpening: string,
  hero: Pick<Hero, 'race' | 'archetype' | 'background'>,
): string {
  const race = (hero.race || '').toLowerCase();
  const arch = (hero.archetype || '').toLowerCase();
  const bg = (hero.background || '').toLowerCase();
  const urgency = SCENARIO_URGENCIES[scenarioKey] || baseOpening;

  const hooks: string[] = [];

  if (race.includes('elf')) {
    hooks.push('Seus sentidos élficos captam um fio de magia antiga vibrando sob a pedra fria.');
  } else if (race.includes('anã') || race.includes('anao')) {
    hooks.push('Seu olhar anão reconhece imediatamente a alvenaria gasta e o cheiro recente de ferro forjado.');
  } else if (race.includes('orc')) {
    hooks.push('Seu instinto feroz sente a tensão de emboscada no ar antes mesmo que o vento mude.');
  } else if (race.includes('dracon')) {
    hooks.push('Suas escamas arrepiam com o leve traço elemental que paira no local.');
  } else if (race.includes('tiefling')) {
    hooks.push('Símbolos ocultos nas sombras parecem responder silenciosamente à sua linhagem infernal.');
  } else if (race.includes('halfling')) {
    hooks.push('Seu faro para perigo nota uma bolsa mal escondida e uma rota discreta de fuga.');
  } else if (race.includes('gnom')) {
    hooks.push('Sua mente curiosa repara num mecanismo sutil quase invisível junto ao marco.');
  }

  if (/ladin/.test(arch)) {
    hooks.push('Como **Ladino**, você já identificou duas sombras observando o ponto cego e o trinco mal preso de um esconderijo.');
  } else if (/b[aá]rbar/.test(arch)) {
    hooks.push('Como **Bárbaro**, o sangue ferve com o rastro de combate recente — você sabe que há presas maiores por perto.');
  } else if (/mag|feiticeir|brux/.test(arch)) {
    hooks.push('Como **Conjurador**, runas apagadas sussurram uma assinatura arcana familiar diante de seus olhos.');
  } else if (/guerreir|paladin/.test(arch)) {
    hooks.push('Como **Combatente**, você avalia instantaneamente a cobertura do terreno e o flanco mais vulnerável.');
  } else if (/patrulh|arqueir/.test(arch)) {
    hooks.push('Como **Patrulheiro**, os rastros frescos indicam peso, pressa e quantos inimigos passaram há pouco.');
  } else if (/cl[eé]rig|druida|bard/.test(arch)) {
    hooks.push('Sua presença chama a atenção dos feridos e desafia o silêncio hostil ao redor.');
  }

  if (/s[aá]bi/.test(bg)) {
    hooks.push('*(Antecedente Sábio)* Você reconhece o selo antigo — pertence a uma ordem esquecida de Valedor.');
  } else if (/soldad/.test(bg)) {
    hooks.push('*(Antecedente Soldado)* Essa emboscada segue formação militar disciplinada.');
  } else if (/crimin/.test(bg)) {
    hooks.push('*(Antecedente Criminoso)* Há um código de ladrões riscado de giz perto da passagem.');
  } else if (/ac[oó]lit/.test(bg)) {
    hooks.push('*(Antecedente Acólito)* Uma prece apagada no marco indica ritual profano recente.');
  } else if (/nobre/.test(bg)) {
    hooks.push('*(Antecedente Nobre)* O brasão rasgado carrega dívida antiga com casas importantes.');
  } else if (/forasteir/.test(bg)) {
    hooks.push('*(Antecedente Forasteiro)* Você leu os sinais do vento e da fauna — algo perturbou o território.');
  }

  return [urgency, hooks.join(' ')].filter(Boolean).join('\n\n');
}

export function buildExclusiveApproach(
  scenarioKey: ScenarioKey,
  hero: Pick<Hero, 'race' | 'archetype' | 'background'>,
): ExclusiveApproach {
  const race = hero.race || '';
  const arch = hero.archetype || '';
  const bg = hero.background || '';
  const lowArch = arch.toLowerCase();
  const lowBg = bg.toLowerCase();

  if (/ladin/.test(lowArch) && /s[aá]bi/.test(lowBg)) {
    return {
      label: `[${arch} • Sábio] Decifrar runas e examinar trincos ocultos`,
      actionText: `Usar minha astúcia de ${race} ${arch} (${bg}) para decifrar os símbolos ocultos e inspecionar discretamente passagens e fechaduras`,
    };
  }
  if (/b[aá]rbar/.test(lowArch)) {
    return {
      label: `[${race || arch}] Farejar o perigo e intimidar a emboscada`,
      actionText: `Usar minha presença brutal de ${race} ${arch} para desafiar as sombras e avaliar o rastro de sangue no chão`,
    };
  }
  if (/mag|feiticeir|brux/.test(lowArch)) {
    return {
      label: `[${arch}] Sentir a assinatura arcana do local`,
      actionText: `Concentrar meu poder de ${race} ${arch} para detectar magia, selos rúnicos e armadilhas arcanas próximas`,
    };
  }
  if (/soldad/.test(lowBg) || /guerreir|paladin/.test(lowArch)) {
    return {
      label: `[${race || bg}] Ler a tática e a cobertura da ponte`,
      actionText: `Avaliar militarmente a formação inimiga e buscar posição elevada ou cobertura estratégica em ${scenarioKey === 'general' ? 'Ponte Velha' : 'torno do local'}`,
    };
  }
  if (/crimin/.test(lowBg) || /ladin/.test(lowArch)) {
    return {
      label: `[${arch}] Buscar atalho furtivo e sinais do submundo`,
      actionText: `Investigar marcas de ladrões e esgueirar-me pelas sombras sem alertar sentinelas`,
    };
  }
  return {
    label: `[${race || arch}] Observar pistas ligadas à minha origem`,
    actionText: `Usar meu treinamento de ${race} ${arch} (${bg || 'viajante'}) para investigar a ameaça imediata com vantagem`,
  };
}

export function buildOriginNpcReaction(
  hero: Pick<Hero, 'race' | 'archetype' | 'background'>,
): { tag: string; line: string; dcDelta: number } {
  const race = (hero.race || '').toLowerCase();
  const arch = (hero.archetype || '').toLowerCase();
  const bg = (hero.background || '').toLowerCase();

  if (race.includes('anã') || race.includes('anao')) {
    return {
      tag: hero.race || 'Anão',
      line: 'Os moradores notam sua postura firme de forja e pedra — respeito silencioso diante da sua palavra.',
      dcDelta: -1,
    };
  }
  if (race.includes('elf')) {
    return {
      tag: hero.race || 'Elfo',
      line: 'Seus traços élficos despertam curiosidade cautelosa, mas sua leitura sutil do terreno revela detalhes que outros ignoram.',
      dcDelta: -1,
    };
  }
  if (race.includes('orc') || race.includes('tiefling')) {
    return {
      tag: hero.race || 'Forasteiro',
      line: 'Alguns olhares recuam desconfiados diante da sua linhagem — mas ninguém ousa subestimar sua presença.',
      dcDelta: 0,
    };
  }
  if (/soldad/.test(bg)) {
    return {
      tag: 'Soldado',
      line: 'A postura militar conquista imediata deferência de guardas e veteranos da estrada.',
      dcDelta: -1,
    };
  }
  if (/s[aá]bi/.test(bg)) {
    return {
      tag: 'Sábio',
      line: 'Sua erudição permite reconhecer selos, linhagens e citações antigas com naturalidade.',
      dcDelta: -1,
    };
  }
  if (/ladin/.test(arch) || /crimin/.test(bg)) {
    return {
      tag: hero.archetype || 'Ladino',
      line: 'Você percebe códigos discretos de giz e olhares nervosos que passam despercebidos aos nobres.',
      dcDelta: -1,
    };
  }
  return {
    tag: hero.archetype || 'Aventureiro',
    line: 'Sua determinação molda a maneira como os viajantes reagem à sua chegada.',
    dcDelta: 0,
  };
}
