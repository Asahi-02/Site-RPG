import { SCENARIOS } from '../data/presets';
import { WEATHER_OPTIONS, getWorldTimePhase } from '../data/rules';
import type { CampaignState, DMResponse, LocalStage } from '../types/rpg';

const LOOT_POOL = [
  'Elmo de Ferro Simples',
  'Escudo de Madeira Simples',
  'Anel de Bronze Simples',
  'Cota de Malha Simples',
  'Botas Élficas Leves',
  'Poção de Cura Simples',
  'Pedra de Amolar',
  'Flechas de Caça',
];

function extractRequestedItem(text: string): string | null {
  const m = text.match(
    /(?:pegar|recolher|guardar|coletar|saquear|tomar)\s+(?:o|a|os|as|um|uma)?\s*([^.,;!?]+)/i,
  );
  if (m && m[1]) {
    const clean = m[1]
      .replace(
        /\b(do altar|no marco|no pedestal|no ch[aã]o|na mochila|da mesa|em sil[eê]ncio|e esconder.*)\b/gi,
        '',
      )
      .trim();
    if (clean.length >= 3 && clean.length <= 36) {
      return clean.charAt(0).toUpperCase() + clean.slice(1);
    }
  }
  return null;
}

function getNextStage(current: LocalStage, progress: number): {
  stage: LocalStage;
  progress: number;
} {
  const nextProgress = progress + 1;
  if (current === 'exploration' && nextProgress >= 2) {
    return { stage: 'encounter', progress: nextProgress };
  }
  if (current === 'encounter' && nextProgress >= 3) {
    return { stage: 'merchant', progress: nextProgress };
  }
  if (current === 'merchant' && nextProgress >= 4) {
    return { stage: 'combat', progress: nextProgress };
  }
  if (current === 'combat' && nextProgress >= 6) {
    return { stage: 'boss', progress: nextProgress };
  }
  return { stage: current, progress: nextProgress };
}

export function generateLocalDMResponse(state: CampaignState, userText: string): DMResponse {
  const lower = userText.toLowerCase();
  const scenario = SCENARIOS[state.scenarioKey] || SCENARIOS.general;
  const equippedNames = Object.values(state.hero.equipped)
    .filter(Boolean)
    .map((i) => i!.name.toLowerCase());
  const bagNames = state.hero.backpack.map((i) => i.name.toLowerCase());
  const loot =
    LOOT_POOL.find(
      (candidate) =>
        !bagNames.includes(candidate.toLowerCase()) &&
        !equippedNames.includes(candidate.toLowerCase()),
    ) || 'Poção de Cura Simples';

  const stageInfo = getNextStage(state.localStage, state.localStageProgress);

  // Resolution after a D20 roll
  if (userText.startsWith('[ROLAGEM D20]')) {
    const isSuccess = userText.includes('SUCESSO') || userText.includes('CRÍTICO 20');
    const isCrit = userText.includes('CRÍTICO 20');
    const isCombatPrompt = userText.toLowerCase().includes('ataque') || userText.toLowerCase().includes('disparo') || Boolean(state.activeEnemy);

    if (isSuccess) {
      return {
        narration: isCrit
          ? `**Feito digno das baladas!** Sua execução é impecável e, em meio aos despojos da cena, você descobre **${loot}** — já guardado na Mochila.`
          : `O dado favorece sua perícia! Você supera o obstáculo com precisão e recolhe **${loot}** pelo caminho.`,
        skillCheck: null,
        hpDelta: 0,
        xpDelta: isCrit ? 45 : 25,
        goldDelta: isCrit ? 15 : 6,
        itemAdded: loot,
        itemsAdded: [loot],
        codexEntry: {
          name: isCrit ? 'Triunfo Lendário' : 'Marco Conquistado',
          note: isCrit
            ? 'Superado com um 20 natural memorável.'
            : 'Superado após um teste bem-sucedido no D20.',
        },
        suggestions: isCombatPrompt
          ? ['Desferir outro golpe', 'Usar habilidade de classe', 'Recuar estrategicamente']
          : ['Abrir Inventário para equipar item', 'Avançar pela estrada', 'Investigar os arredores'],
        nextLocalStage: stageInfo.stage,
        nextLocalProgress: stageInfo.progress,
      };
    }

    const dmg = isCombatPrompt ? -3 : -2;
    return {
      narration: `O destino cobra seu preço! Um golpe de raspão rompe sua guarda (**${dmg} PV**), obrigando você a recuar um passo para recompor o fôlego.`,
      skillCheck: null,
      hpDelta: dmg,
      xpDelta: 10,
      conditionAdded:
        userText.includes('FALHA CRÍTICA')
          ? {
              type: 'sangrando',
              label: 'Sangrando',
              turnsRemaining: 2,
              description: 'Ferimento aberto sofre 1 PV por turno.',
            }
          : null,
      suggestions: ['Beber Poção de Cura na Mochila', 'Tentar contra-ataque cuidadoso', 'Buscar cobertura'],
      nextLocalStage: stageInfo.stage,
      nextLocalProgress: stageInfo.progress,
    };
  }

  // If already in combat and user tries to attack
  if (state.activeEnemy && /atacar|golpear|espada|adaga|arco|flecha|disparar|lutar|machado|martelo/.test(lower)) {
    const isRanged = /arco|flecha|disparar|atirar|besta/.test(lower);
    const weapon = isRanged
      ? state.hero.equipped.ranged
      : state.hero.equipped.melee || state.hero.equipped.offhand;
    const stat = isRanged ? 'DES' : 'FOR';
    return {
      narration: weapon
        ? `Você firma **${weapon.name}** e mira os pontos fracos de **${state.activeEnemy.name}**!`
        : `De mãos limpas, você investe contra **${state.activeEnemy.name}** com determinação!`,
      skillCheck: {
        stat,
        label: weapon ? `Ataque com ${weapon.name}` : 'Ataque Improvisado',
        dc: state.activeEnemy.ac,
        reason: `Atingir ${state.activeEnemy.name} (CA ${state.activeEnemy.ac}).`,
        isCombat: true,
      },
      hpDelta: 0,
      suggestions: ['Usar habilidade de classe', 'Fintar e recuar', 'Tentar fugir do combate'],
    };
  }

  // Looting explicit items
  const requested = extractRequestedItem(userText);
  if (requested || /ba[uú]|saquear|vasculhar|recolher|pegar/.test(lower)) {
    const foundItem = requested || loot;
    return {
      narration: `Você se aproxima com cautela e guarda **${foundItem}** no alforje. Clique nele no Inventário para equipar. No mesmo instante, um farfalhar inquietante ecoa adiante!`,
      skillCheck: {
        stat: 'SAB',
        label: 'Percepção de Emboscada',
        dc: 12,
        reason: 'Identificar o que se moveu próximo a você.',
        skill: 'Percepção',
      },
      hpDelta: 0,
      xpDelta: 10,
      goldDelta: 4,
      itemAdded: foundItem,
      itemsAdded: [foundItem],
      suggestions: ['Preparar arma e vigiar', 'Esgueirar-se pelas sombras', 'Chamar quem está oculto'],
      nextLocalStage: stageInfo.stage,
      nextLocalProgress: stageInfo.progress,
    };
  }

  // Conversation / NPC interaction
  if (/conversar|falar|perguntar|negociar|estalajadeiro|mercador/.test(lower)) {
    const npc = scenario.npcs[0];
    return {
      narration: `Você se aproxima de **${npc.name}** (*${npc.role}*). *"Os caminhos estão perigosos esta noite,"* sussurra a figura, *"mantenha o aço afiado se pretende alcançar o coração desta região."*`,
      skillCheck: {
        stat: 'CAR',
        label: `Persuasão com ${npc.name}`,
        dc: 11,
        reason: 'Obter informações úteis ou apoio na jornada.',
        skill: 'Persuasão',
      },
      hpDelta: 0,
      xpDelta: 10,
      npcMet: npc,
      suggestions: ['Abrir Mercador da Estrada', 'Seguir em direção ao perigo', 'Investigar os rumores'],
      nextLocalStage: stageInfo.stage,
      nextLocalProgress: stageInfo.progress,
    };
  }

  // Stage-driven boss encounter (checked before generic combat regex)
  if (!state.activeEnemy && stageInfo.stage === 'boss') {
    const boss = scenario.boss;
    return {
      narration: `O ar fica pesado e silencioso. Diante do marco final, surge o terror desta região: **${boss.name}**! É hora de provar seu valor.`,
      skillCheck: null,
      hpDelta: 0,
      enemyEncounter: { ...boss },
      weatherChange: WEATHER_OPTIONS[(state.turnCount + 2) % WEATHER_OPTIONS.length],
      suggestions: ['Atacar o chefe!', 'Usar habilidade de classe', 'Beber poção antes de investir'],
      nextLocalStage: 'boss',
      nextLocalProgress: stageInfo.progress,
    };
  }

  // Social / peaceful negotiation check (prevents random highway ambush when talking or asking prices!)
  const isPeacefulSocial = /pergunt|quanto custa|pre[cç]o|b[uú]ssola|compr|convers|diplom|barganh|negoci|saudar|compriment/i.test(
    lower,
  );
  if (!state.activeEnemy && isPeacefulSocial) {
    const phase = getWorldTimePhase(state.worldTime);
    const socialReplies = [
      `Sob a luz ${phase.phrase}, um morador local mede suas palavras antes de responder em **${state.title}**: *"Tudo aqui tem seu preço — mas quem mostra boas maneiras pode conseguir uma informação valiosa."*`,
      `Sua abordagem calma em **${state.title}** desarma a tensão inicial. Um mercador inclina a cabeça com um meio-sorriso e oferece um trato discreto.`,
      `Ao ouvir sua pergunta com atenção, um guarda próximo aponta para uma mesa afastada: *"Se busca negócios justos ou rumores frescos, fale com cuidado — há ouvidos demais por perto."*`,
    ];
    const idx = (state.turnCount + lower.length) % socialReplies.length;
    return {
      narration: socialReplies[idx],
      skillCheck: {
        stat: 'CAR',
        label: 'Negociação & Persuasão',
        dc: 12,
        reason: 'Ganhar a confiança ou desconto do interlocutor.',
        skill: 'Persuasão',
      },
      hpDelta: 0,
      suggestions: ['Tentar reduzir o preço (CAR)', 'Pedir informações sobre o perigo local', 'Agradecer e seguir caminho'],
      nextLocalStage: stageInfo.stage,
      nextLocalProgress: stageInfo.progress,
    };
  }

  // Stage-driven narrative progression
  if (!state.activeEnemy && (stageInfo.stage === 'combat' || /emboscada|enfrentar|atacar|desafiar|inimigo|monstro/.test(lower))) {
    const enemyDef = scenario.enemies[state.turnCount % scenario.enemies.length] || scenario.enemies[0];
    const isPort = state.scenarioKey === 'port';
    const isCatacombs = state.scenarioKey === 'catacombs';
    const isTavern = state.scenarioKey === 'tavern';
    const taunt = isPort
      ? `*"Larga a bolsa no cais, forasteiro — esta maré pertence à nossa tripulação!"*`
      : isCatacombs
        ? `Um silêncio gélido precede o ataque. A criatura ergue sua arma antiga sem dizer uma palavra.`
        : isTavern
          ? `*"Você olhou para a mesa errada esta noite!"* — uma cadeira voa pelos ares.`
          : `*"Dê meia-volta, viajante, ou deixe seu ouro aqui!"*`;
    return {
      narration: `Sombras se erguem diante de você! **${enemyDef.name}** bloqueia a passagem com olhar hostil: ${taunt}`,
      skillCheck: null,
      hpDelta: 0,
      enemyEncounter: { ...enemyDef },
      suggestions: ['Atacar com minha arma', 'Usar habilidade de classe', 'Tentar fugir'],
      nextLocalStage: 'combat',
      nextLocalProgress: stageInfo.progress,
    };
  }

  if (/arco|flecha|disparar|mirar|atirar/.test(lower)) {
    const ranged = state.hero.equipped.ranged;
    return {
      narration: ranged
        ? `Você puxa a corda de **${ranged.name}**, sentindo a tensão firme enquanto alinha a flecha contra o alvo.`
        : `Sem um arco equipado, você improvisa com uma pedra afiada!`,
      skillCheck: {
        stat: 'DES',
        label: ranged ? `Disparo com ${ranged.name}` : 'Arremesso Improvisado',
        dc: ranged ? 12 : 15,
        reason: 'Atingir o alvo à distância.',
        isCombat: true,
      },
      hpDelta: 0,
      suggestions: ['Buscar posição elevada', 'Recuar mantendo mira', 'Trocar para Espada'],
      nextLocalStage: stageInfo.stage,
      nextLocalProgress: stageInfo.progress,
    };
  }

  if (/atacar|golpear|espada|adaga|lutar/.test(lower)) {
    const melee = state.hero.equipped.melee || state.hero.equipped.offhand;
    return {
      narration: melee
        ? `Você empunha **${melee.name}** e desfere um arco veloz contra a ameaça à frente!`
        : `De mãos limpas, você tenta subjugar o oponente na força bruta!`,
      skillCheck: {
        stat: 'FOR',
        label: melee ? `Ataque com ${melee.name}` : 'Combate Desarmado',
        dc: melee ? 12 : 15,
        reason: 'Vencer a defesa do oponente.',
        isCombat: true,
      },
      hpDelta: 0,
      suggestions: ['Fintar e recuar', 'Usar o terreno a favor', 'Intimidar o inimigo'],
      nextLocalStage: stageInfo.stage,
      nextLocalProgress: stageInfo.progress,
    };
  }

  if (/investigar|observar|olhar|procurar|examinar/.test(lower)) {
    const possibleWeather = state.turnCount % 4 === 0 ? WEATHER_OPTIONS[(state.turnCount / 4) % WEATHER_OPTIONS.length] : null;
    const timePhrase =
      state.worldTime === 'Amanhecer'
        ? 'ao Amanhecer'
        : state.worldTime === 'Tarde'
          ? 'pela Tarde'
          : state.worldTime === 'Crepúsculo'
            ? 'ao Crepúsculo'
            : 'à Noite';
    return {
      narration: `Você examina os detalhes do local com olhar atento. Sob a luz ${timePhrase} e clima **${state.weather}**, marcas recentes revelam a passagem de aliados ou inimigos.`,
      skillCheck: {
        stat: 'INT',
        label: 'Investigação Minuciosa',
        dc: 12,
        reason: 'Descobrir pistas ocultas e passagens secretas.',
        skill: 'Arcanismo',
      },
      hpDelta: 0,
      xpDelta: 10,
      weatherChange: possibleWeather,
      suggestions: ['Vasculhar o local por itens', 'Seguir as pistas encontradas', 'Conversar com um local'],
      nextLocalStage: stageInfo.stage,
      nextLocalProgress: stageInfo.progress,
    };
  }

  const phase = getWorldTimePhase(state.worldTime);
  const timePhrase = phase.phrase;
  const fallbackPool = [
    `Você avança por **${state.title}** ${timePhrase}. Sob clima **${state.weather}**, ecos distantes e passos cautelosos quebram a calmaria — algo mudou no caminho.`,
    `Seus olhos percorrem **${state.title}** ${timePhrase}. O ar úmido traz cheiro de fumaça e ferro, enquanto uma sombra cruza rapidamente entre as colunas.`,
    `Cada passo em **${state.title}** revela detalhes novos: tábuas rangendo, um brasão gasto pelo tempo e pistas frescas sob o clima **${state.weather}**.`,
    `Em **${state.title}**, o silêncio ${timePhrase} parece carregado de expectativa. Um detalhe discreto no chão chama sua atenção e pede cautela.`,
    `Você ajusta seu equipamento enquanto explora **${state.title}** ${timePhrase}. Ao longe, vozes abafadas e o farfalhar do vento indicam movimento à frente.`,
    `A travessia por **${state.title}** ${timePhrase} exige atenção redobrada. Um vestígio recém-deixado aponta duas rotas distintas adiante.`,
  ];
  const lastDmText = [...state.messages].reverse().find((m) => m.role === 'dm')?.text || '';
  let pickIdx = (state.turnCount * 3 + lower.length + state.messages.length) % fallbackPool.length;
  if (fallbackPool[pickIdx] === lastDmText) {
    pickIdx = (pickIdx + 1) % fallbackPool.length;
  }

  return {
    narration: fallbackPool[pickIdx],
    skillCheck: {
      stat: 'DES',
      label: 'Furtividade & Prontidão',
      dc: 12,
      reason: 'Mover-se em segurança pelo caminho.',
      skill: 'Furtividade',
    },
    hpDelta: 0,
    suggestions: ['Vasculhar o caminho por itens', 'Investigar os arredores', 'Avançar rumo ao próximo local'],
    nextLocalStage: stageInfo.stage,
    nextLocalProgress: stageInfo.progress,
  };
}

export function buildLocalMemorySummary(state: CampaignState): string {
  const recent = state.messages
    .filter((m) => m.role === 'player' || m.role === 'dm')
    .slice(-10)
    .map((m) => (m.role === 'player' ? `Herói: ${m.text.slice(0, 70)}` : `Cena: ${m.text.slice(0, 90)}`));
  const activeQuests = state.quests
    .filter((q) => q.status === 'ativa')
    .map((q) => q.title)
    .join(', ');
  return `Resumo até o turno ${state.turnCount} em ${state.title} (${state.worldTime}, ${state.weather}). Missões ativas: ${activeQuests || 'nenhuma'}. Últimos eventos: ${recent.slice(-3).join(' | ')}.`;
}
