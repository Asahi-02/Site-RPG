import { SCENARIOS } from '../data/presets';
import { getWorldTimePhase } from '../data/rules';
import { classifyEnemyKind } from '../utils/assets';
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

function getNextStage(
  current: LocalStage,
  progress: number,
  bossesDefeatedCount: number,
): { stage: LocalStage; progress: number } {
  if (current === 'epilogue' || bossesDefeatedCount > 0) {
    return { stage: 'epilogue', progress: progress + 1 };
  }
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

function getBiomeAtmospherePool(state: CampaignState): string[] {
  const phase = getWorldTimePhase(state.worldTime).phrase;
  const key = state.scenarioKey;
  if (key === 'tavern') {
    return [
      `Dentro de **${state.title}** ${phase}, copos tilintam e vozes baixam quando alguém olha para sua mesa.`,
      `A fumaça da lareira sobe entre as vigas escuras de **${state.title}**, revelando olhares atentos atrás dos pilares de carvalho.`,
      `Um assobio discreto cruza o salão de **${state.title}** — alguém deixou um recado dobrado sob uma caneca.`,
    ];
  }
  if (key === 'port') {
    return [
      `No cais de **${state.title}** ${phase}, cabos estalam contra os mastros e a névoa salgada encobre as docas.`,
      `O cheiro de alcatrão e maresia domina **${state.title}**, enquanto caixas recém-desembarcadas aguardam sem vigilância aparente.`,
      `Passos apressados ecoam no trapiche úmido de **${state.title}**, rumo a um bote meio escondido.`,
    ];
  }
  if (key === 'catacombs' || key === 'citadel') {
    return [
      `Entre as paredes frias de **${state.title}** ${phase}, gotas d'água marcam o silêncio entre as lajes antigas.`,
      `A luz trêmula revela inscrições desgastadas nos arcos de pedra de **${state.title}** e rastros de poeira recém-perturbada.`,
      `Um sopro gélido escapa das fendas profundas de **${state.title}**, agitando as sombras adiante.`,
    ];
  }
  if (key === 'dragon' || key === 'eclipse') {
    return [
      `Sob o horizonte carregado de **${state.title}** ${phase}, o chão vibra suavemente com calor e energia antiga.`,
      `Cinzas finas dançam sobre a rocha escura de **${state.title}**, contornando marcas de garras e ruínas partidas.`,
      `O vento seco atravessa **${state.title}** trazendo ecos distantes e um presságio que exige decisão.`,
    ];
  }
  // Open road / forest (zero hallucinated indoor columns or creaking floorboards!)
  return [
    `Ao longo de **${state.title}** ${phase}, o vento agita os carvalhos e revela pegadas frescas no cascalho próximo à ponte.`,
    `A estrada de **${state.title}** segue ladeada por mato alto e marcos de pedra cobertos de musgo sob clima **${state.weather}**.`,
    `Um corvo levanta voo das árvores próximas em **${state.title}**, sinalizando movimento adiante na curva do riacho.`,
    `Entre as raízes antigas de **${state.title}**, você encontra fivelas arrancadas e marcas de roda que fogem da rota principal.`,
    `A travessia por **${state.title}** ${phase} pede cautela: o murmúrio da água encobre passos na margem oposta.`,
    `Um marco caído à beira da trilha em **${state.title}** aponta duas rotas: o atalho pela mata ou a ponte de pedra vigiada.`,
  ];
}

function buildEnemyIntro(enemyName: string, scenarioKey: CampaignState['scenarioKey']): string {
  const kind = classifyEnemyKind(enemyName);
  if (kind === 'beast') {
    return `Um rosnado gutural ecoa entre as pedras! **${enemyName}** abaixa o focinho, arrepia o pelo e salta à frente com presas à mostra!`;
  }
  if (kind === 'undead') {
    return `O ar esfria de súbito e um rangido sepulcral quebra o silêncio. **${enemyName}** ergue sua lâmina oxidada com órbitas vazias fixas em você.`;
  }
  if (kind === 'dragon') {
    return `O chão treme sob o peso de asas ancestrais! **${enemyName}** inspira brasas ardentes e ruge contra sua presença.`;
  }
  if (scenarioKey === 'port') {
    return `Sombras saltam dos caixotes! **${enemyName}** bloqueia o cais: *"Larga a bolsa, forasteiro — esta maré pertence à nossa tripulação!"*`;
  }
  if (scenarioKey === 'tavern') {
    return `Uma cadeira se estilhaça no salão! **${enemyName}** saca o aço: *"Você encarou a mesa errada esta noite!"*`;
  }
  return `Uma figura hostil surge na passagem! **${enemyName}** bloqueia o caminho: *"Dê meia-volta, viajante, ou deixe seu ouro aqui!"*`;
}

export function generateLocalDMResponse(
  state: CampaignState,
  userText: string,
  selectedTone?: string,
): DMResponse {
  const lower = userText.toLowerCase();
  const scenario = SCENARIOS[state.scenarioKey] || SCENARIOS.general;
  const bossesDefeated = state.bossesDefeatedCount || 0;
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

  const stageInfo = getNextStage(state.localStage, state.localStageProgress, bossesDefeated);

  // Resolution after a D20 roll — with genuine BG3-style "Fail Forward" outcomes!
  if (userText.startsWith('[ROLAGEM D20]')) {
    const isSuccess = userText.includes('SUCESSO') || userText.includes('CRÍTICO 20');
    const isCrit = userText.includes('CRÍTICO 20');
    const isFumble = userText.includes('FALHA CRÍTICA');
    const isCombatPrompt =
      userText.toLowerCase().includes('ataque') ||
      userText.toLowerCase().includes('disparo') ||
      Boolean(state.activeEnemy);

    if (isSuccess) {
      return {
        narration: isCrit
          ? `Feito digno das baladas! Sua execução é impecável e, em meio aos despojos da cena, você descobre **${loot}** — já guardado na Mochila.`
          : `O dado favorece sua perícia! Você supera o obstáculo com precisão, encontra **${loot}** e abre um caminho mais seguro adiante.`,
        skillCheck: null,
        hpDelta: 0,
        xpDelta: isCrit ? 45 : 25,
        goldDelta: isCrit ? 15 : 6,
        itemAdded: loot,
        itemsAdded: [loot],
        codexEntry: {
          name: isCrit ? 'Triunfo Lendário' : 'Pista Decifrada',
          note: isCrit
            ? 'Superado com um 20 natural memorável.'
            : `Vantagem conquistada em ${state.title} (${state.worldTime}).`,
        },
        suggestions: isCombatPrompt
          ? ['Desferir outro golpe', 'Usar habilidade de classe', 'Recuar estrategicamente']
          : ['Avançar pela trilha aberta', 'Investigar as pistas coletadas', 'Visitar a Cidade ou Acampar'],
        nextLocalStage: stageInfo.stage,
        nextLocalProgress: stageInfo.progress,
      };
    }

    // Fail Forward (never just flat punishment or dead-end!)
    const failPool = isCombatPrompt
      ? [
          'Seu golpe passa raspando, mas o impacto quebra a postura do inimigo — porém você sofre um contra-ataque (**-3 PV**). A abertura continua viva!',
          'Você escorrega na pedra úmida e leva um corte superficial (**-3 PV**), mas percebe uma brecha na guarda inimiga para o próximo turno.',
        ]
      : [
          'Uma pedra solta rola pelo barranco e denuncia sua presença (**-2 PV** no recuo apressado) — mas o alarme faz o vigia deixar cair um **mapa rasgado** revelando o atalho!',
          'Sua tentativa falha com ruído e custa **-2 PV** por um tropeço, porém a cena avança: vozes revelam que a guarda da ponte está prestes a trocar de turno.',
          'O lacre cede com um estalo e um pequeno ferrão fere sua mão (**-2 PV**), mas o compartimento oculto se abre mesmo assim — revelando um novo caminho.',
        ];
    const failText = failPool[state.turnCount % failPool.length];
    return {
      narration: failText,
      skillCheck: null,
      hpDelta: isCombatPrompt ? -3 : -2,
      xpDelta: 12,
      conditionAdded: isFumble
        ? {
            type: 'sangrando',
            label: 'Sangrando',
            turnsRemaining: 2,
            description: 'Ferimento aberto sofre 1 PV por turno.',
          }
        : null,
      suggestions: isCombatPrompt
        ? ['Aproveitar a abertura e contra-atacar', 'Beber Poção de Cura', 'Tentar fugir do combate']
        : ['Recolher o mapa/pista revelada', 'Recuar para posição segura', 'Conversar ou intimidar os vigias'],
      nextLocalStage: stageInfo.stage,
      nextLocalProgress: stageInfo.progress,
    };
  }

  // Post-Boss Epilogue — NEVER respawn defeated boss!
  if (!state.activeEnemy && (bossesDefeated > 0 || state.localStage === 'epilogue')) {
    return {
      narration: `Com o chefe de **${state.title}** já derrotado, a tensão se dissipa. O despacho encontrado junto aos despojos aponta para novas intrigas em outra região — você pode explorar os arredores, visitar a **Cidade**, descansar no **Acampamento** ou partir para o próximo cenário no Salão Inicial.`,
      skillCheck: null,
      hpDelta: 0,
      suggestions: [
        'Procurar pistas sobre o próximo cenário',
        'Visitar a Cidade para negociar tesouros',
        'Descansar no Acampamento sob as estrelas',
      ],
      nextLocalStage: 'epilogue',
      nextLocalProgress: state.localStageProgress + 1,
    };
  }

  // Active combat attack handling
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

  // --- INTENT-FIRST ROUTER (BG3 Style: player's chosen approach ALWAYS matters first!) ---

  // 1. Specific questions / lore about the opening hook (helmet, courier, tower, dispatch)
  if (/quem|elmo|despacho|mensagem|lacre|carta|torre|rastro|selo/.test(lower) && !/pegar|recolher|atacar/.test(lower)) {
    return {
      narration: `Ao investigar de perto os vestígios em **${state.title}**, você nota a cera negra marcada com uma insígnia quebrada da guarda. Os rastros mostram que duas pessoas passaram com pressa rumo ao norte — uma delas ferida — e um batedor local pode saber quem pagou pela emboscada.`,
      skillCheck: {
        stat: 'INT',
        label: 'Análise do Selo & Rastros',
        dc: 11,
        reason: 'Identificar a origem da insígnia e o tempo desde a emboscada.',
        skill: 'Investigação',
      },
      hpDelta: 0,
      xpDelta: 12,
      suggestions: [
        'Seguir os rastros discretamente',
        'Interrogar quem vigia a ponte',
        'Guardar o despacho e procurar atalho',
      ],
      nextLocalStage: stageInfo.stage,
      nextLocalProgress: stageInfo.progress,
    };
  }

  // 2. Intimidation / Threats (or Ameaçador tone!)
  if (/intimid|amea[cç]|grit|exigir|desafiar as sombras/.test(lower) || selectedTone === 'ameacador') {
    return {
      narration: `Sua voz severa ecoa por **${state.title}**. Entre as pedras e árvores, o silêncio aperta por um instante antes de um sussurro tenso responder à sua provocação.`,
      skillCheck: {
        stat: 'CAR',
        label: 'Intimidação na Passagem',
        dc: 12,
        reason: 'Fazer espiões recuarem ou revelar sua posição sem luta imediata.',
        skill: 'Intimidação',
      },
      hpDelta: 0,
      xpDelta: 10,
      suggestions: [
        'Exigir passagem livre imediatamente',
        'Preparar arma caso avancem',
        'Oferecer trégua em troca de informação',
      ],
      nextLocalStage: stageInfo.stage,
      nextLocalProgress: stageInfo.progress,
    };
  }

  // 3. Stealth / Lockpicking / Trickery
  if (/furtiv|esgueir|escond|arromb|fechadur|trinco|sombra|por baixo da ponte/.test(lower)) {
    return {
      narration: `Você se abaixa fora da linha de visão e busca ângulos cegos em **${state.title}**, evitando galhos secos e vigias desatentos.`,
      skillCheck: {
        stat: 'DES',
        label: 'Furtividade & Arrombamento',
        dc: 12,
        reason: 'Flanquear a ameaça ou abrir um compartimento oculto sem ser visto.',
        skill: 'Furtividade',
      },
      hpDelta: 0,
      xpDelta: 12,
      suggestions: [
        'Observar a ronda inimiga antes de agir',
        'Distrair os guardas com um ruído',
        'Avançar pelas sombras até o marco',
      ],
      nextLocalStage: stageInfo.stage,
      nextLocalProgress: stageInfo.progress,
    };
  }

  // 4. Arcane / Magic detection
  if (/detectar magia|runa|arcana|magia|feiti[cç]|símbolo|selo rúnico/.test(lower)) {
    return {
      narration: `Você canaliza percepção arcana sobre **${state.title}**. Um tenue brilho azulado contorna marcas antigas de proteção e aponta um foco de energia oculto adiante.`,
      skillCheck: {
        stat: 'INT',
        label: 'Leitura Arcana',
        dc: 11,
        reason: 'Decifrar runas e prever armadilhas mágicas.',
        skill: 'Arcanismo',
      },
      hpDelta: 0,
      xpDelta: 12,
      suggestions: [
        'Desarmar a runa com cuidado',
        'Seguir o rastro arcano',
        'Anotar os símbolos no Códice',
      ],
      nextLocalStage: stageInfo.stage,
      nextLocalProgress: stageInfo.progress,
    };
  }

  // 5. Peaceful Social / Negotiation / Questions (prevents forced ambush when talking!)
  const isPeacefulSocial =
    /pergunt|quanto custa|pre[cç]o|b[uú]ssola|compr|convers|diplom|barganh|negoci|saudar|compriment|falar|estalajadeiro|mercador/i.test(
      lower,
    ) || selectedTone === 'diplomatico' && /falar|pedir|ajuda|trato|ouro/.test(lower);
  if (!state.activeEnemy && isPeacefulSocial) {
    const npc = scenario.npcs[0];
    const phase = getWorldTimePhase(state.worldTime);
    const socialReplies = [
      `Sob a luz ${phase.phrase}, **${npc.name}** (*${npc.role}*) mede suas palavras em **${state.title}**: *"Tudo aqui tem seu preço — mas quem mostra boas maneiras consegue ouvir o que a estrada esconde."*`,
      `Sua abordagem calma em **${state.title}** desarma a tensão inicial. Um viajante inclina a cabeça com respeito e oferece um acordo discreto.`,
      `Ao ouvir sua pergunta com atenção, um guarda próximo aponta para um banco afastado: *"Se busca negócios justos ou rumores frescos, fale baixo — há ouvidos demais por perto."*`,
    ];
    const idx = (state.turnCount + lower.length) % socialReplies.length;
    return {
      narration: socialReplies[idx],
      skillCheck: {
        stat: 'CAR',
        label: 'Negociação & Persuasão',
        dc: 12,
        reason: 'Ganhar a confiança, pista extra ou desconto do interlocutor.',
        skill: 'Persuasão',
      },
      hpDelta: 0,
      npcMet: npc,
      suggestions: ['Pedir informações sobre o perigo local', 'Tentar reduzir o preço (CAR)', 'Agradecer e seguir caminho'],
      nextLocalStage: stageInfo.stage,
      nextLocalProgress: stageInfo.progress,
    };
  }

  // 6. Explicit looting
  const requested = extractRequestedItem(userText);
  if (requested || /ba[uú]|saquear|vasculhar|recolher|pegar/.test(lower)) {
    const foundItem = requested || loot;
    return {
      narration: `Você se aproxima com cautela e guarda **${foundItem}** no alforje. No mesmo instante, um movimento inquietante ecoa adiante!`,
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

  // 7. Stage-driven boss encounter (guarded strictly by bossesDefeated === 0!)
  if (!state.activeEnemy && stageInfo.stage === 'boss' && bossesDefeated === 0) {
    const boss = scenario.boss;
    return {
      narration: `O ar fica pesado e silencioso. Diante do marco final, surge o guardião sombrio desta região: **${boss.name}**! *"Nenhum portador do selo atravessa esta ponte vivo!"*`,
      skillCheck: null,
      hpDelta: 0,
      enemyEncounter: { ...boss },
      suggestions: ['Atacar o chefe!', 'Usar habilidade de classe', 'Beber poção antes de investir'],
      nextLocalStage: 'boss',
      nextLocalProgress: stageInfo.progress,
    };
  }

  // 8. Stage-driven combat encounter (with proper beast/undead/humanoid intros!)
  if (
    !state.activeEnemy &&
    (stageInfo.stage === 'combat' || /emboscada|enfrentar|atacar|desafiar|inimigo|monstro/.test(lower))
  ) {
    const enemyDef = scenario.enemies[state.turnCount % scenario.enemies.length] || scenario.enemies[0];
    return {
      narration: buildEnemyIntro(enemyDef.name, state.scenarioKey),
      skillCheck: null,
      hpDelta: 0,
      enemyEncounter: { ...enemyDef },
      suggestions: ['Atacar com minha arma', 'Usar habilidade de classe', 'Tentar fugir'],
      nextLocalStage: 'combat',
      nextLocalProgress: stageInfo.progress,
    };
  }

  // 9. Biome-accurate atmospheric fallback (never repeats last text, never hallucinates indoor columns!)
  const fallbackPool = getBiomeAtmospherePool(state);
  const lastDmText = [...state.messages].reverse().find((m) => m.role === 'dm')?.text || '';
  let pickIdx = (state.turnCount * 3 + lower.length + state.messages.length) % fallbackPool.length;
  if (fallbackPool[pickIdx] === lastDmText) {
    pickIdx = (pickIdx + 1) % fallbackPool.length;
  }

  const toneCheck =
    selectedTone === 'cauteloso'
      ? { stat: 'SAB' as const, label: 'Percepção Cautelosa', skill: 'Percepção' as const }
      : selectedTone === 'sarcastico'
        ? { stat: 'CAR' as const, label: 'Blefe & Ironia', skill: 'Enganação' as const }
        : { stat: 'DES' as const, label: 'Furtividade & Prontidão', skill: 'Furtividade' as const };

  return {
    narration: fallbackPool[pickIdx],
    skillCheck: {
      stat: toneCheck.stat,
      label: toneCheck.label,
      dc: 12,
      reason: 'Mover-se com segurança e perceber perigos no caminho.',
      skill: toneCheck.skill,
    },
    hpDelta: 0,
    suggestions: ['Investigar pistas ao redor', 'Recolher suprimentos úteis', 'Avançar rumo ao próximo marco'],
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
