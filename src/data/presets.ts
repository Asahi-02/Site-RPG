import type {
  CampaignState,
  DiceSkinDef,
  DiceSkinKey,
  HeroPreset,
  ScenarioDef,
  ScenarioKey,
  SkillName,
  SlotKey,
} from '../types/rpg';
import { generateId } from '../utils/id';
import type { CharacterAppearance, DifficultyMode } from '../types/expansion';
import { getClassTreeForPreset } from './classTrees';
import { SCENARIO_PROGRESSION } from './scenariosMeta';
import { createItem } from './items';
import { getNextLevelXp } from './rules';
import { buildReactiveOpening } from './bg3Narrative';

export const CURRENT_SCHEMA_VERSION = 2;

export const HERO_PRESETS: HeroPreset[] = [
  {
    id: 'kaelen',
    name: 'Kaelen',
    archetype: 'Humano Arqueiro',
    portraitId: 'archer',
    desc: 'Arqueiro medieval completo com equipamento simples em cada um dos 8 espaços do corpo.',
    stats: { FOR: 12, DES: 16, CON: 13, INT: 11, SAB: 14, CAR: 10 },
    equipped: {
      head: 'Capuz de Couro Simples',
      armor: 'Roupa de Couro Simples',
      melee: 'Espada Simples',
      ranged: 'Arco Simples',
      offhand: 'Adaga Simples',
      hands: 'Braçadeiras de Couro Simples',
      boots: 'Botas de Couro Simples',
      relic: 'Anel de Bronze Simples',
    },
    backpack: ['Elmo de Ferro Simples', 'Escudo de Madeira Simples', 'Tocha Simples', 'Poção de Cura Simples', 'Flechas de Caça'],
    proficiencies: ['Percepção', 'Sobrevivência'],
    classAbility: {
      name: 'Tiro Preciso',
      description: 'Ganha Vantagem e +2 no próximo ataque à distância ou teste de Destreza.',
      restType: 'short',
      maxCharges: 1,
      effectType: 'attack_buff',
    },
    startingGold: 30,
  },
  {
    id: 'torvin',
    name: 'Torvin',
    archetype: 'Anão Guerreiro',
    portraitId: 'knight',
    desc: 'Combatente robusto com elmo de ferro, cota de malha, espada, besta de mão e escudo.',
    stats: { FOR: 16, DES: 10, CON: 16, INT: 10, SAB: 13, CAR: 11 },
    equipped: {
      head: 'Elmo de Ferro Simples',
      armor: 'Cota de Malha Simples',
      melee: 'Espada Simples',
      ranged: 'Besta de Mão Simples',
      offhand: 'Escudo de Madeira Simples',
      hands: 'Manoplas de Couro Simples',
      boots: 'Botas de Couro Simples',
      relic: 'Medalhão da Forja',
    },
    backpack: ['Adaga Simples', 'Tocha Simples', 'Poção de Cura Simples'],
    proficiencies: ['Atletismo', 'Sobrevivência'],
    classAbility: {
      name: 'Postura Defensiva',
      description: 'Concede Abençoado (+1 CA, +2 testes) por 3 turnos e recupera +3 PV.',
      restType: 'short',
      maxCharges: 1,
      effectType: 'defense_buff',
    },
    startingGold: 25,
  },
  {
    id: 'elyndra',
    name: 'Elyndra',
    archetype: 'Elfa Maga Rúnica',
    portraitId: 'mage',
    desc: 'Conjuradora com capuz, túnica de viagem, cajado, funda rúnica, adaga e anel de bronze.',
    stats: { FOR: 9, DES: 14, CON: 12, INT: 17, SAB: 14, CAR: 12 },
    equipped: {
      head: 'Capuz de Linho Simples',
      armor: 'Túnica de Viagem Simples',
      melee: 'Cajado Simples',
      ranged: 'Funda Rúnica Simples',
      offhand: 'Adaga Simples',
      hands: 'Luvas de Seda Simples',
      boots: 'Botas de Couro Simples',
      relic: 'Anel de Bronze Simples',
    },
    backpack: ['Grimório de Aprendiz', 'Poção de Cura Simples'],
    proficiencies: ['Arcanismo', 'Percepção'],
    classAbility: {
      name: 'Seta Rúnica',
      description: 'Dispara energia arcana certeira (causa 1d8+INT no inimigo ativo ou fortalece seu ataque).',
      restType: 'short',
      maxCharges: 1,
      effectType: 'arcane_burst',
    },
    startingGold: 35,
  },
  {
    id: 'veyra',
    name: 'Veyra',
    archetype: 'Ladina das Estradas',
    portraitId: 'rogue',
    desc: 'Exploradora ágil com capuz, roupa de couro, espada, arco, adaga, luvas e amuleto.',
    stats: { FOR: 10, DES: 17, CON: 12, INT: 13, SAB: 11, CAR: 15 },
    equipped: {
      head: 'Capuz de Couro Simples',
      armor: 'Roupa de Couro Simples',
      melee: 'Espada Simples',
      ranged: 'Arco Simples',
      offhand: 'Adaga Simples',
      hands: 'Luvas de Couro Simples',
      boots: 'Botas de Couro Simples',
      relic: 'Amuleto da Estrada',
    },
    backpack: ['Anel de Bronze Simples', 'Tocha Simples', 'Poção de Cura Simples'],
    proficiencies: ['Furtividade', 'Persuasão'],
    classAbility: {
      name: 'Ataque Furtivo',
      description: 'Desaparece nas sombras (condição Furtivo: Vantagem e +2 no próximo golpe).',
      restType: 'short',
      maxCharges: 1,
      effectType: 'stealth',
    },
    startingGold: 40,
  },
  {
    id: 'aldric',
    name: 'Aldric',
    archetype: 'Paladino da Aurora',
    portraitId: 'paladin',
    desc: 'Guerreiro sagrado juramentado com cota de malha, espada, escudo e selo solar.',
    stats: { FOR: 15, DES: 10, CON: 14, INT: 10, SAB: 13, CAR: 15 },
    equipped: {
      head: 'Elmo de Ferro Simples',
      armor: 'Cota de Malha Simples',
      melee: 'Espada Simples',
      ranged: 'Besta de Mão Simples',
      offhand: 'Escudo de Madeira Simples',
      hands: 'Manoplas de Couro Simples',
      boots: 'Botas de Couro Simples',
      relic: 'Símbolo Solar Simples',
    },
    backpack: ['Poção de Cura Simples', 'Tocha Simples'],
    proficiencies: ['Persuasão', 'Atletismo'],
    classAbility: {
      name: 'Imposição de Mãos',
      description: 'Cura +6 PV de vitalidade e concede a bênção Abençoado por 2 turnos.',
      restType: 'long',
      maxCharges: 1,
      effectType: 'heal',
    },
    startingGold: 28,
  },
  {
    id: 'brunna',
    name: 'Brunna',
    archetype: 'Bárbara das Montanhas',
    portraitId: 'barbarian',
    desc: 'Guerreira indomável armada com machado de batalha, pele resistente e fúria ancestral.',
    stats: { FOR: 17, DES: 13, CON: 16, INT: 8, SAB: 12, CAR: 10 },
    equipped: {
      head: 'Elmo de Ferro Simples',
      armor: 'Roupa de Couro Simples',
      melee: 'Machado de Batalha',
      ranged: 'Arco Simples',
      offhand: 'Adaga Simples',
      hands: 'Braçadeiras de Couro Simples',
      boots: 'Botas de Couro Simples',
      relic: 'Talismã de Osso',
    },
    backpack: ['Pedra de Amolar', 'Poção de Cura Simples'],
    proficiencies: ['Atletismo', 'Sobrevivência'],
    classAbility: {
      name: 'Fúria Ancestral',
      description: 'Entra em frenesi (+2 ATQ, +1 CA e Vantagem por 3 turnos).',
      restType: 'short',
      maxCharges: 1,
      effectType: 'attack_buff',
    },
    startingGold: 18,
  },
  {
    id: 'cedric',
    name: 'Cedric',
    archetype: 'Bardo da Taverna',
    portraitId: 'bard',
    desc: 'Menestrel astuto que empunha sabre e alaúde, encantando cortes e enganando guardas.',
    stats: { FOR: 10, DES: 15, CON: 12, INT: 13, SAB: 12, CAR: 17 },
    equipped: {
      head: 'Chapéu de Viajante',
      armor: 'Roupa de Couro Simples',
      melee: 'Sabre Simples',
      ranged: 'Arco Simples',
      offhand: 'Alaúde de Carvalho',
      hands: 'Luvas de Seda Simples',
      boots: 'Botas de Couro Simples',
      relic: 'Anel de Bronze Simples',
    },
    backpack: ['Poção de Cura Simples', 'Tocha Simples'],
    proficiencies: ['Persuasão', 'Furtividade'],
    classAbility: {
      name: 'Inspiração Bárdica',
      description: 'Entoa uma balada heróica: Vantagem e +2 no próximo teste ou ataque e +3 PV.',
      restType: 'short',
      maxCharges: 1,
      effectType: 'inspire',
    },
    startingGold: 45,
  },
  {
    id: 'miriam',
    name: 'Miriam',
    archetype: 'Clériga da Luz',
    portraitId: 'cleric',
    desc: 'Curandeira devota protegida por malha e escudo, portando martelo e relíquia sagrada.',
    stats: { FOR: 12, DES: 10, CON: 14, INT: 12, SAB: 17, CAR: 14 },
    equipped: {
      head: 'Capuz de Linho Simples',
      armor: 'Cota de Malha Simples',
      melee: 'Martelo de Guerra',
      ranged: 'Funda Rúnica Simples',
      offhand: 'Escudo de Madeira Simples',
      hands: 'Luvas de Couro Simples',
      boots: 'Botas de Couro Simples',
      relic: 'Relíquia da Luz',
    },
    backpack: ['Elixir Maior de Vitalidade', 'Tocha Simples'],
    proficiencies: ['Percepção', 'Arcanismo'],
    classAbility: {
      name: 'Prece Restauradora',
      description: 'Restaura +7 PV, remove veneno/sangramento e abençoa o herói.',
      restType: 'long',
      maxCharges: 1,
      effectType: 'heal',
    },
    startingGold: 32,
  },
];

export const SCENARIOS: Record<ScenarioKey, ScenarioDef> = {
  general: {
    key: 'general',
    tag: 'Cenário Geral Medieval',
    title: 'Estrada Real de Valedor',
    desc: 'Uma encruzilhada medieval clássica entre bosque, ponte de pedra, ruína antiga e taverna ao longe.',
    memory:
      'Viajando pela Estrada Real de Valedor, próximo à Ponte Velha e às ruínas da Torre do Vigia.',
    opening:
      'A brisa da tarde move as copas dos carvalhos ao longo da Estrada Real de Valedor. Diante de uma ponte de pedra, você avista um **Elmo de Ferro Simples** abandonado junto a um marco antigo e rastros recentes que sobem em direção à Torre do Vigia.',
    weather: 'Ensolarado',
    suggestedAmbient: 'forest',
    codex: [
      {
        name: 'Estrada Real de Valedor',
        note: 'Rota medieval cercada por bosques, pontes antigas e vilarejos.',
      },
      {
        name: 'Torre do Vigia',
        note: 'Ruína na colina onde viajantes relataram luzes de tochas à noite.',
      },
    ],
    quests: [
      {
        title: 'Segredos da Torre do Vigia',
        description: 'Descubra quem acende as luzes noturnas na colina e proteja os viajantes.',
        xpReward: 100,
      },
    ],
    npcs: [],
    mapNodes: [
      {
        id: 'ponte',
        name: 'Ponte Velha',
        description: 'Encruzilhada comercial cercada por carvalhos antigos.',
        x: 60,
        y: 130,
        connections: ['bosque', 'taverna'],
        status: 'current',
      },
      {
        id: 'bosque',
        name: 'Bosque dos Sussurros',
        description: 'Trilha sombria com rastros de bandidos.',
        x: 165,
        y: 70,
        connections: ['ponte', 'torre'],
        status: 'discovered',
      },
      {
        id: 'taverna',
        name: 'Estalagem do Javali',
        description: 'Abrigo seguro com lareira e boatos da região.',
        x: 170,
        y: 185,
        connections: ['ponte', 'torre'],
        status: 'discovered',
      },
      {
        id: 'torre',
        name: 'Torre do Vigia',
        description: 'Fortaleza arruinada onde ecoam cânticos estranhos.',
        x: 290,
        y: 115,
        connections: ['bosque', 'taverna'],
        status: 'locked',
      },
    ],
    suggestions: [
      'Recolher o Elmo de Ferro Simples no marco',
      'Preparar minha arma e vigiar a ponte',
      'Seguir os rastros até a Torre do Vigia',
    ],
    enemies: [
      {
        name: 'Salteador da Estrada',
        hp: 12,
        ac: 12,
        intent: 'Golpe traiçoeiro com adaga enferrujada',
        damageDice: 'd6',
        atkBonus: 2,
        xpReward: 45,
        goldReward: 15,
        lootItem: 'Adaga Sombria',
      },
      {
        name: 'Lobo Cinzento Alfa',
        hp: 14,
        ac: 13,
        intent: 'Investida para derrubar e morder',
        damageDice: 'd6',
        atkBonus: 3,
        xpReward: 55,
        goldReward: 10,
        lootItem: 'Poção de Cura Simples',
      },
    ],
    boss: {
      name: 'Capitão Malakor da Torre',
      hp: 26,
      ac: 14,
      intent: 'Varredura pesada com espada de guerra',
      damageDice: 'd10',
      atkBonus: 4,
      xpReward: 140,
      goldReward: 65,
      lootItem: 'Espada Longa de Prata',
    },
  },
  citadel: {
    key: 'citadel',
    tag: 'Exploração & Masmorra',
    title: 'A Cidadela Sem Estrelas',
    desc: 'Desça às galerias de pedra de uma fortaleza ancestral em busca do Astrolábio de Obsidiana.',
    memory:
      'Explorando os salões da Cidadela Sem Estrelas em busca do Astrolábio de Obsidiana.',
    opening:
      'Tochas azuladas tremulam nas muralhas quando você adentra o pátio da **Cidadela Sem Estrelas**. Sobre um pedestal partido repousa um *Medalhão Estelar* coberto de poeira, enquanto passos metálicos ecoam na galeria superior.',
    weather: 'Nevoeiro',
    suggestedAmbient: 'dungeon',
    codex: [
      {
        name: 'Cidadela Sem Estrelas',
        note: 'Fortaleza subterrânea erguida por astrônomos antigos.',
      },
    ],
    quests: [
      {
        title: 'O Astrolábio de Obsidiana',
        description: 'Alcance o observatório central e recupere a relíquia perdida.',
        xpReward: 120,
      },
    ],
    npcs: [
      {
        name: 'Espectro de Varen',
        role: 'Antigo Astrônomo',
        relation: 'neutro',
        location: 'Pátio dos Arcos',
      },
    ],
    mapNodes: [
      {
        id: 'patio',
        name: 'Pátio dos Arcos',
        description: 'Entrada subterrânea iluminada por fogo azul.',
        x: 55,
        y: 125,
        connections: ['biblioteca', 'claustro'],
        status: 'current',
      },
      {
        id: 'biblioteca',
        name: 'Galeria dos Astros',
        description: 'Corredor repleto de mapas celestes.',
        x: 165,
        y: 65,
        connections: ['patio', 'observatorio'],
        status: 'discovered',
      },
      {
        id: 'claustro',
        name: 'Claustro Partido',
        description: 'Salão de colunas caídas e sentinelas.',
        x: 165,
        y: 185,
        connections: ['patio', 'observatorio'],
        status: 'discovered',
      },
      {
        id: 'observatorio',
        name: 'Observatório Astral',
        description: 'Câmara final onde repousa o Astrolábio.',
        x: 295,
        y: 125,
        connections: ['biblioteca', 'claustro'],
        status: 'locked',
      },
    ],
    suggestions: [
      'Pegar o Medalhão Estelar do pedestal',
      'Mirar a galeria superior com cautela',
      'Esgueirar-se até a porta lateral',
    ],
    enemies: [
      {
        name: 'Sentinela de Bronze',
        hp: 15,
        ac: 14,
        intent: 'Estocada precisa de alabarda',
        damageDice: 'd8',
        atkBonus: 3,
        xpReward: 60,
        goldReward: 20,
        lootItem: 'Elmo da Guarda Real',
      },
    ],
    boss: {
      name: 'Guardião Astral de Obsidiana',
      hp: 30,
      ac: 15,
      intent: 'Pulso estelar cortante',
      damageDice: 'd10',
      atkBonus: 4,
      xpReward: 160,
      goldReward: 80,
      lootItem: 'Anel do Guardião',
    },
  },
  dragon: {
    key: 'dragon',
    tag: 'Infiltração & Covil',
    title: 'O Tesouro de Ignis',
    desc: 'Atravesse o salão de um dragão adormecido para recuperar o Cálice Solar.',
    memory: 'Infiltrado nas cavernas do Monte Brasa diante do dragão adormecido Ignis.',
    opening:
      'O calor envolve a câmara principal onde o dragão **Ignis** dorme sobre montanhas de moedas antigas. Ao seu lado no chão há um *Escudo de Madeira Simples* largado por outro aventureiro, e mais adiante brilha o **Cálice Solar**.',
    weather: 'Tempestade',
    suggestedAmbient: 'dungeon',
    codex: [
      { name: 'Ignis, o Adormecido', note: 'Dragão vermelho ancião de audição aguçada.' },
    ],
    quests: [
      {
        title: 'Recuperar o Cálice Solar',
        description: 'Escape do Monte Brasa com a relíquia sagrada sem virar cinzas.',
        xpReward: 150,
      },
    ],
    npcs: [
      {
        name: 'Soraya, a Escapada',
        role: 'Batedora Ferida',
        relation: 'aliado',
        location: 'Fenda Basáltica',
      },
    ],
    mapNodes: [
      {
        id: 'fenda',
        name: 'Fenda Basáltica',
        description: 'Passagem estreita que oculta o cheiro humano.',
        x: 55,
        y: 130,
        connections: ['pilha', 'ponte_lava'],
        status: 'current',
      },
      {
        id: 'pilha',
        name: 'Montanha de Ouro',
        description: 'Tesouros espalhados ao redor do covil.',
        x: 170,
        y: 80,
        connections: ['fenda', 'trono'],
        status: 'discovered',
      },
      {
        id: 'ponte_lava',
        name: 'Arco de Magma',
        description: 'Ponte natural sobre o rio incandescente.',
        x: 170,
        y: 185,
        connections: ['fenda', 'trono'],
        status: 'discovered',
      },
      {
        id: 'trono',
        name: 'Covil de Ignis',
        description: 'O coração flamejante onde brilha o Cálice Solar.',
        x: 295,
        y: 125,
        connections: ['pilha', 'ponte_lava'],
        status: 'locked',
      },
    ],
    suggestions: [
      'Recolher o Escudo de Madeira Simples',
      'Esgueirar-se até o Cálice Solar',
      'Observar a respiração do dragão',
    ],
    enemies: [
      {
        name: 'Kobold Vigia das Brasas',
        hp: 11,
        ac: 12,
        intent: 'Disparo de funda flamejante',
        damageDice: 'd6',
        atkBonus: 2,
        xpReward: 40,
        goldReward: 22,
        lootItem: 'Pedra de Amolar',
      },
    ],
    boss: {
      name: 'Ignis, o Jovem Wyrm',
      hp: 34,
      ac: 15,
      intent: 'Sopro de brasas e garras',
      damageDice: 'd12',
      atkBonus: 5,
      xpReward: 190,
      goldReward: 120,
      lootItem: 'Lâmina Rúnica de Valedor',
    },
  },
  tavern: {
    key: 'tavern',
    tag: 'Intriga & Mistério',
    title: 'Taverna da Névoa Rubra',
    desc: 'Uma noite chuvosa numa estalagem isolada onde todos parecem esconder um segredo mortal.',
    memory:
      'Hospedado na Taverna da Névoa Rubra durante uma tempestade, investigando um selo ensanguentado.',
    opening:
      'A chuva açoita as janelas da **Taverna da Névoa Rubra** enquanto a lareira crepita. Um mensageiro encapuzado cai sobre sua mesa murmurando: *"Não confie no estalajadeiro..."* e deixa um **Selo de Prata** escorregar até suas mãos.',
    weather: 'Tempestade',
    suggestedAmbient: 'tavern',
    codex: [
      {
        name: 'Taverna da Névoa Rubra',
        note: 'Estalagem antiga na fronteira onde espiões trocam contratos.',
      },
    ],
    quests: [
      {
        title: 'O Traidor da Estalagem',
        description: 'Identifique o assassino antes que o amanhecer chegue.',
        xpReward: 110,
      },
    ],
    npcs: [
      {
        name: 'Garrick',
        role: 'Estalajadeiro',
        relation: 'neutro',
        location: 'Salão Principal',
      },
      {
        name: 'Lira',
        role: 'Barda Observadora',
        relation: 'aliado',
        location: 'Canto da Lareira',
      },
    ],
    mapNodes: [
      {
        id: 'salao',
        name: 'Salão Principal',
        description: 'Mesas de carvalho, fumaça e sussurros.',
        x: 65,
        y: 125,
        connections: ['adega', 'quartos'],
        status: 'current',
      },
      {
        id: 'adega',
        name: 'Adega Subterrânea',
        description: 'Barris de hidromel e passagens secretas.',
        x: 175,
        y: 185,
        connections: ['salao', 'torre_sino'],
        status: 'discovered',
      },
      {
        id: 'quartos',
        name: 'Corredor dos Quartos',
        description: 'Portas trancadas e pistas recentes.',
        x: 175,
        y: 70,
        connections: ['salao', 'torre_sino'],
        status: 'discovered',
      },
      {
        id: 'torre_sino',
        name: 'Sótão do Sino',
        description: 'Refúgio oculto do líder dos espiões.',
        x: 295,
        y: 125,
        connections: ['adega', 'quartos'],
        status: 'locked',
      },
    ],
    suggestions: [
      'Investigar o Selo de Prata deixado na mesa',
      'Conversar discretamente com a barda Lira',
      'Descer para observar a adega subterrânea',
    ],
    enemies: [
      {
        name: 'Espião Encapuzado',
        hp: 13,
        ac: 13,
        intent: 'Estocada rápida de adaga envenenada',
        damageDice: 'd6',
        atkBonus: 3,
        xpReward: 50,
        goldReward: 25,
        lootItem: 'Elixir Maior de Vitalidade',
      },
    ],
    boss: {
      name: 'Corvo Vermelho',
      hp: 28,
      ac: 14,
      intent: 'Sequência mortal de lâminas duplas',
      damageDice: 'd8',
      atkBonus: 4,
      xpReward: 150,
      goldReward: 75,
      lootItem: 'Botas Élficas Leves',
    },
  },
  catacombs: {
    key: 'catacombs',
    tag: 'Horror & Necrópole',
    title: 'Catacumbas do Rei Sem Coroa',
    desc: 'Corredores gélidos repletos de túmulos profanados, runas antigas e mortos inquietos.',
    memory: 'Descendo às Catacumbas do Rei Sem Coroa em busca do origem da praga sombria.',
    opening:
      'O ar gélido das **Catacumbas do Rei Sem Coroa** carrega o odor de incenso velho e terra úmida. No primeiro ossário, uma *Tocha Simples* queima sem se consumir ao lado de um sarcófago entreaberto.',
    weather: 'Neve',
    suggestedAmbient: 'dungeon',
    codex: [
      {
        name: 'Rei Sem Coroa',
        note: 'Monarca esquecido cujo nome foi apagado de todas as crônicas.',
      },
    ],
    quests: [
      {
        title: 'Selar a Cripta Real',
        description: 'Derrote a força que desperta os mortos e sele o túmulo principal.',
        xpReward: 130,
      },
    ],
    npcs: [
      {
        name: 'Irmã Helga',
        role: 'Guardiã da Capela',
        relation: 'aliado',
        location: 'Entrada da Cripta',
      },
    ],
    mapNodes: [
      {
        id: 'ossario',
        name: 'Primeiro Ossário',
        description: 'Galeria inicial com sarcófagos de pedra.',
        x: 60,
        y: 125,
        connections: ['nave', 'poco'],
        status: 'current',
      },
      {
        id: 'nave',
        name: 'Nave dos Cavaleiros',
        description: 'Estátuas fúnebres alinhadas no escuro.',
        x: 170,
        y: 70,
        connections: ['ossario', 'cripta'],
        status: 'discovered',
      },
      {
        id: 'poco',
        name: 'Poço de Cinzas',
        description: 'Câmara de rituais antigos.',
        x: 170,
        y: 185,
        connections: ['ossario', 'cripta'],
        status: 'discovered',
      },
      {
        id: 'cripta',
        name: 'Cripta do Rei',
        description: 'O trono fúnebre do Rei Sem Coroa.',
        x: 295,
        y: 125,
        connections: ['nave', 'poco'],
        status: 'locked',
      },
    ],
    suggestions: [
      'Examinar o sarcófago entreaberto',
      'Avançar com cuidado pela Nave dos Cavaleiros',
      'Procurar inscrições rúnicas nas paredes',
    ],
    enemies: [
      {
        name: 'Esqueleto Juramentado',
        hp: 14,
        ac: 13,
        intent: 'Golpe enferrujado de espada larga',
        damageDice: 'd8',
        atkBonus: 3,
        xpReward: 55,
        goldReward: 18,
        lootItem: 'Escudo do Leão',
      },
    ],
    boss: {
      name: 'O Rei Sem Coroa',
      hp: 32,
      ac: 15,
      intent: 'Ceifada espectral que drena o calor',
      damageDice: 'd10',
      atkBonus: 4,
      xpReward: 175,
      goldReward: 95,
      lootItem: 'Amuleto Solar',
    },
  },
  port: {
    key: 'port',
    tag: 'Aventura & Mar Aberto',
    title: 'Porto dos Corsários',
    desc: 'Docas enevoadas, contrabandistas, tavernas salgadas e um mapa para a Ilha de Vidro.',
    memory: 'Chegou ao Porto dos Corsários em busca de uma embarcação para a Ilha de Vidro.',
    opening:
      'Gaivotas gritam acima das velas rasgadas no **Porto dos Corsários**. No cais de madeira molhada, um contramestre de perna de pau anuncia um leilão secreto de uma *Bússola Antiga* enquanto guardas marcham na entrada.',
    weather: 'Nevoeiro',
    suggestedAmbient: 'rain',
    codex: [
      {
        name: 'Porto dos Corsários',
        note: 'Cidade livre governada por capitães e guildas mercantes.',
      },
    ],
    quests: [
      {
        title: 'A Carta Náutica Perdida',
        description: 'Obtenha a bússola ou a carta náutica rumo à Ilha de Vidro.',
        xpReward: 115,
      },
    ],
    npcs: [
      {
        name: 'Capitã Mara',
        role: 'Navegadora',
        relation: 'neutro',
        location: 'Cais Oeste',
      },
    ],
    mapNodes: [
      {
        id: 'cais',
        name: 'Cais Oeste',
        description: 'Trapiches úmidos e navios atracados.',
        x: 55,
        y: 125,
        connections: ['mercado', 'farol'],
        status: 'current',
      },
      {
        id: 'mercado',
        name: 'Mercado Salgado',
        description: 'Barracas de contrabandistas e leilões.',
        x: 170,
        y: 75,
        connections: ['cais', 'galeao'],
        status: 'discovered',
      },
      {
        id: 'farol',
        name: 'Farol Partido',
        description: 'Vista ampla de toda a baía.',
        x: 170,
        y: 185,
        connections: ['cais', 'galeao'],
        status: 'discovered',
      },
      {
        id: 'galeao',
        name: 'Galeão Maré Negra',
        description: 'Nau capitânia carregada de tesouros.',
        x: 295,
        y: 125,
        connections: ['mercado', 'farol'],
        status: 'locked',
      },
    ],
    suggestions: [
      'Aproximar-se do leilão da Bússola Antiga',
      'Conversar com a Capitã Mara sobre um navio',
      'Observar os guardas do alto do farol',
    ],
    enemies: [
      {
        name: 'Bucaneiro da Maré Negra',
        hp: 14,
        ac: 13,
        intent: 'Corte largo de sabre curvo',
        damageDice: 'd8',
        atkBonus: 3,
        xpReward: 55,
        goldReward: 26,
        lootItem: 'Arco Longo Élfico',
      },
    ],
    boss: {
      name: 'Capitão Draven Barba-de-Ferro',
      hp: 30,
      ac: 14,
      intent: 'Tiro de pistola rúnica e investida de sabre',
      damageDice: 'd10',
      atkBonus: 4,
      xpReward: 165,
      goldReward: 110,
      lootItem: 'Armadura de Placas Antiga',
    },
  },
  eclipse: {
    key: 'eclipse',
    tag: 'Endgame',
    title: 'Abismo do Eclipse',
    desc: 'Desafio supremo desbloqueado após vencer 3+ cenários. Enfrente o Arconte do Eclipse!',
    memory: 'Atravessou o portal astral até o Abismo do Eclipse para selar a fenda cósmica.',
    opening:
      'O céu se parte em prata e obsidiana sobre o **Abismo do Eclipse**. Constelações despedaçadas flutuam sobre passarelas antigas onde o **Arconte do Eclipse** desperta de seu sono milenar.',
    weather: 'Tempestade',
    suggestedAmbient: 'dungeon',
    codex: [
      {
        name: 'Abismo do Eclipse',
        note: 'Fenda astral onde o destino dos reinos é julgado.',
      },
    ],
    quests: [
      {
        title: 'Selar o Eclipse Eterno',
        description: 'Derrote o Arconte do Eclipse e conquiste o dado Ouro Celestial.',
        xpReward: 400,
      },
    ],
    npcs: [
      {
        name: 'Oráculo de Prata',
        role: 'Guardiã Astral',
        relation: 'aliado',
        location: 'Limiar Cósmico',
      },
    ],
    mapNodes: [
      {
        id: 'limiar',
        name: 'Limiar Cósmico',
        description: 'Entrada do abismo iluminada por eclipses.',
        x: 60,
        y: 125,
        connections: ['espelho', 'altar'],
        status: 'current',
      },
      {
        id: 'espelho',
        name: 'Espelho das Eras',
        description: 'Plataforma suspensa no vácuo.',
        x: 175,
        y: 70,
        connections: ['limiar', 'trono_eclipse'],
        status: 'discovered',
      },
      {
        id: 'altar',
        name: 'Altar da Lua Negra',
        description: 'Onde relíquias lendárias ganham poder.',
        x: 175,
        y: 185,
        connections: ['limiar', 'trono_eclipse'],
        status: 'discovered',
      },
      {
        id: 'trono_eclipse',
        name: 'Trono do Arconte',
        description: 'Batalha final pelo destino de todos os reinos.',
        x: 295,
        y: 125,
        connections: ['espelho', 'altar'],
        status: 'locked',
      },
    ],
    suggestions: [
      'Preparar habilidades e poções para o desafio final',
      'Avançar até o Espelho das Eras',
      'Desafiar o Arconte do Eclipse',
    ],
    enemies: [
      {
        name: 'Vigia do Vácuo',
        hp: 26,
        ac: 15,
        intent: 'Raio astral perfurante',
        damageDice: 'd10',
        atkBonus: 5,
        xpReward: 110,
        goldReward: 55,
        lootItem: 'Elixir Maior de Vitalidade',
      },
    ],
    boss: {
      name: 'Arconte do Eclipse',
      hp: 58,
      ac: 17,
      intent: 'Nova do Eclipse — devastação em área',
      damageDice: 'd12',
      atkBonus: 6,
      xpReward: 380,
      goldReward: 220,
      lootItem: 'Lâmina Rúnica de Valedor',
    },
  },
  custom: {
    key: 'custom',
    tag: 'Criação Livre',
    title: 'Forjar Meu Próprio Reino',
    desc: 'Escreva o cenário medieval que desejar para o Mestre conduzir.',
    memory: 'Crônica medieval autoral.',
    opening:
      'Você segue por uma estrada medieval cercada por bosques e torres antigas, pronto para escrever a própria lenda.',
    weather: 'Ensolarado',
    suggestedAmbient: 'forest',
    codex: [{ name: 'Crônica Autoral', note: 'Cenário criado pelo jogador.' }],
    quests: [
      {
        title: 'A Primeira Descoberta',
        description: 'Explore os arredores do seu reino autoral e revele seu primeiro mistério.',
        xpReward: 100,
      },
    ],
    npcs: [
      {
        name: 'Andarilho Misterioso',
        role: 'Viajante',
        relation: 'neutro',
        location: 'Estrada Inicial',
      },
    ],
    mapNodes: [
      {
        id: 'inicio',
        name: 'Ponto de Partida',
        description: 'O marco inicial da sua lenda.',
        x: 70,
        y: 125,
        connections: ['horizonte', 'ruina'],
        status: 'current',
      },
      {
        id: 'horizonte',
        name: 'Vilarejo Próximo',
        description: 'Povoado de onde vêm os primeiros rumores.',
        x: 185,
        y: 75,
        connections: ['inicio', 'cidadela'],
        status: 'discovered',
      },
      {
        id: 'ruina',
        name: 'Ruína Esquecida',
        description: 'Vestígios antigos tomados por musgo.',
        x: 185,
        y: 180,
        connections: ['inicio', 'cidadela'],
        status: 'discovered',
      },
      {
        id: 'cidadela',
        name: 'Fortaleza do Horizonte',
        description: 'O destino final deste capítulo.',
        x: 295,
        y: 125,
        connections: ['horizonte', 'ruina'],
        status: 'locked',
      },
    ],
    suggestions: [
      'Preparar meu equipamento e olhar ao redor',
      'Explorar arredores com cautela',
      'Procurar itens úteis',
    ],
    enemies: [
      {
        name: 'Guardião Errante',
        hp: 13,
        ac: 12,
        intent: 'Avanço determinado com lâmina antiga',
        damageDice: 'd8',
        atkBonus: 2,
        xpReward: 50,
        goldReward: 20,
        lootItem: 'Poção de Cura Simples',
      },
    ],
    boss: {
      name: 'Senhor das Sombras',
      hp: 28,
      ac: 14,
      intent: 'Golpe sombrio devastador',
      damageDice: 'd10',
      atkBonus: 4,
      xpReward: 150,
      goldReward: 80,
      lootItem: 'Amuleto Solar',
    },
  },
};

export const SCENARIO_ORDER: ScenarioKey[] = [
  'general',
  'tavern',
  'port',
  'citadel',
  'catacombs',
  'dragon',
  'eclipse',
  'custom',
];

export const DICE_SKINS: Record<DiceSkinKey, DiceSkinDef> = {
  obsidian: {
    name: 'Obsidiana & Ouro',
    baseRGB: [30, 22, 16],
    highlightRGB: [82, 58, 34],
    edge: '#e3b656',
    num: '#faeac8',
    critGlow: 'rgba(227, 179, 76, 0.65)',
    fumbleGlow: 'rgba(184, 51, 42, 0.65)',
  },
  ruby: {
    name: 'Rubi Dracônico',
    baseRGB: [88, 16, 18],
    highlightRGB: [178, 38, 36],
    edge: '#f2c96b',
    num: '#fff3d6',
    critGlow: 'rgba(235, 168, 65, 0.65)',
    fumbleGlow: 'rgba(220, 45, 45, 0.7)',
  },
  ivory: {
    name: 'Marfim Real',
    baseRGB: [212, 196, 161],
    highlightRGB: [246, 236, 212],
    edge: '#8c6223',
    num: '#7a1c14',
    critGlow: 'rgba(220, 168, 52, 0.58)',
    fumbleGlow: 'rgba(184, 42, 36, 0.6)',
  },
  emerald: {
    name: 'Esmeralda Élfica',
    baseRGB: [14, 58, 42],
    highlightRGB: [40, 134, 92],
    edge: '#d8be73',
    num: '#f2f7e8',
    critGlow: 'rgba(120, 235, 168, 0.62)',
    fumbleGlow: 'rgba(198, 48, 48, 0.65)',
  },
  steel: {
    name: 'Aço Forjado',
    baseRGB: [52, 60, 70],
    highlightRGB: [132, 146, 162],
    edge: '#d6dde5',
    num: '#ffffff',
    critGlow: 'rgba(218, 232, 250, 0.6)',
    fumbleGlow: 'rgba(205, 58, 48, 0.65)',
  },
  arcane: {
    name: 'Cristal Arcano',
    baseRGB: [38, 22, 82],
    highlightRGB: [108, 68, 204],
    edge: '#7ee6ff',
    num: '#f0faff',
    critGlow: 'rgba(116, 228, 255, 0.68)',
    fumbleGlow: 'rgba(230, 56, 98, 0.68)',
  },
  bone: {
    name: 'Osso Antigo',
    baseRGB: [158, 142, 118],
    highlightRGB: [216, 200, 174],
    edge: '#473623',
    num: '#23160a',
    critGlow: 'rgba(230, 186, 86, 0.58)',
    fumbleGlow: 'rgba(165, 36, 30, 0.65)',
  },
  celestial: {
    name: 'Ouro Celestial',
    baseRGB: [176, 128, 32],
    highlightRGB: [255, 232, 148],
    edge: '#fff8dc',
    num: '#241404',
    critGlow: 'rgba(255, 224, 130, 0.85)',
    fumbleGlow: 'rgba(218, 92, 235, 0.7)',
  },
  shattered: {
    name: 'Destino Partido',
    baseRGB: [32, 28, 38],
    highlightRGB: [72, 62, 84],
    edge: '#e066ff',
    num: '#f8e6ff',
    critGlow: 'rgba(224, 102, 255, 0.78)',
    fumbleGlow: 'rgba(255, 92, 58, 0.82)',
  },
  luckyGold: {
    name: 'Ouro da Sorte',
    baseRGB: [188, 138, 28],
    highlightRGB: [248, 224, 132],
    edge: '#2d8659',
    num: '#241404',
    critGlow: 'rgba(110, 232, 160, 0.78)',
    fumbleGlow: 'rgba(184, 51, 42, 0.65)',
  },
};

export function createCampaignState(
  scenarioKey: ScenarioKey = 'general',
  heroPreset: HeroPreset = HERO_PRESETS[0],
  customText = '',
  customOverrides?: Partial<
    Pick<HeroPreset, 'name' | 'archetype' | 'stats' | 'portraitId' | 'proficiencies' | 'equipped' | 'startingGold'> & {
      title?: string;
      expertises?: SkillName[];
      maxHp?: number;
      portraitUrl?: string;
      race?: string;
      background?: string;
      alignment?: string;
      backstory?: string;
      appearance?: CharacterAppearance;
      difficulty?: DifficultyMode;
      veteranHero?: CampaignState['hero'];
      unlockedTalents?: string[];
      customScenarioMeta?: CampaignState['customScenarioMeta'];
      originFeat?: string;
      cantrips?: string[];
      level1Spells?: string[];
    }
  >,
): CampaignState {
  const scenario =
    SCENARIOS[scenarioKey] && scenarioKey !== 'custom' ? SCENARIOS[scenarioKey] : SCENARIOS.custom;

  const isCustom = scenarioKey === 'custom';
  const veteran = customOverrides?.veteranHero;
  const classTree = getClassTreeForPreset(veteran?.presetId || heroPreset.id);
  const scenarioProg = SCENARIO_PROGRESSION[scenarioKey] || SCENARIO_PROGRESSION.general;
  const customMeta = customOverrides?.customScenarioMeta;
  const heroName = veteran?.name || customOverrides?.name?.trim() || heroPreset.name;
  const heroArchetype = veteran?.archetype || customOverrides?.archetype?.trim() || heroPreset.archetype;
  const heroRace = veteran?.race || customOverrides?.race?.trim() || undefined;
  const heroBackground = veteran?.background || customOverrides?.background?.trim() || undefined;
  const heroAlignment = veteran?.alignment || customOverrides?.alignment?.trim() || undefined;
  const heroBackstory = veteran?.backstory || customOverrides?.backstory?.trim() || undefined;
  const stats = { ...(veteran?.stats || customOverrides?.stats || heroPreset.stats) };
  const conBonus = Math.max(0, Math.floor((stats.CON - 10) / 2));
  const maxHp = veteran
    ? veteran.maxHp
    : typeof customOverrides?.maxHp === 'number' && customOverrides.maxHp > 0
      ? Math.round(customOverrides.maxHp)
      : 12 + conBonus * 2;

  const equippedSource = customOverrides?.equipped || heroPreset.equipped;
  const equippedEntries = (Object.entries(equippedSource) as Array<[SlotKey, string]>).map(
    ([slot, name]) => [slot, name ? createItem(name) : null] as const,
  );
  const equipped = veteran
    ? { ...veteran.equipped }
    : (Object.fromEntries(equippedEntries) as Record<SlotKey, ReturnType<typeof createItem> | null>);

  const proficiencies = veteran
    ? [...veteran.proficiencies]
    : customOverrides?.proficiencies && customOverrides.proficiencies.length > 0
      ? [...customOverrides.proficiencies]
      : [...heroPreset.proficiencies];

  const hasMagicInitiate =
    /iniciado em magia|s[aá]bi/i.test(`${customOverrides?.originFeat || ''} ${heroBackground || ''}`) ||
    Boolean(customOverrides?.level1Spells?.length);
  const startingSpellSlots = /mago|maga|feiticeir|cl[eé]rig|druida|bardo/i.test(heroArchetype)
    ? { 1: { used: 0, max: 2 } }
    : /bruxo/i.test(heroArchetype)
      ? { 1: { used: 0, max: 1 } }
      : /patrulh|arqueir|paladin/i.test(heroArchetype)
        ? { 1: { used: 0, max: 2 } }
        : hasMagicInitiate
          ? { 1: { used: 0, max: 1 } }
          : undefined;
  const isBarbarian = /b[aá]rbar/i.test(heroArchetype);
  const startingRages = isBarbarian ? 2 : undefined;

  const startingGold = veteran
    ? veteran.currency.gold
    : typeof customOverrides?.startingGold === 'number' && Number.isFinite(customOverrides.startingGold)
      ? Math.max(0, Math.round(customOverrides.startingGold))
      : heroPreset.startingGold ?? 25;

  const backpack = veteran
    ? veteran.backpack.map((item) => ({ ...item }))
    : heroPreset.backpack.map((name) => createItem(name));
  const baseOpening = isCustom
    ? customText.trim()
      ? `${customText.trim()}\n\nCom seu equipamento pronto, o que **${heroName}** decide fazer primeiro?`
      : scenario.opening
    : scenario.opening;
  const opening = isCustom
    ? baseOpening
    : buildReactiveOpening(scenarioKey, baseOpening, {
        race: heroRace,
        archetype: heroArchetype,
        background: heroBackground,
      });

  const baseMemory = isCustom ? customText.trim() || scenario.memory : scenario.memory;
  const memory = heroBackstory ? `${baseMemory} Origem: ${heroBackstory.slice(0, 220)}` : baseMemory;

  const now = Date.now();
  const baseCodex = (
    isCustom
      ? [{ name: 'Crônica Autoral', note: customText.trim() || 'Cenário criado pelo jogador.' }]
      : scenario.codex
  ).map((entry) => ({
    id: generateId(),
    ...entry,
  }));

  if (heroBackstory) {
    baseCodex.unshift({
      id: generateId(),
      name: `Origem de ${heroName}`,
      note: heroBackstory,
    });
  }

  const customNodes =
    isCustom && customMeta?.locations && customMeta.locations.length >= 2
      ? customMeta.locations.slice(0, 4).map((loc, idx, arr) => ({
          id: `custom_node_${idx}`,
          name: loc.trim() || `Região ${idx + 1}`,
          description: idx === arr.length - 1 ? `Domínio de ${customMeta.bossName}.` : 'Local descoberto na crônica autoral.',
          x: 60 + idx * 90,
          y: idx % 2 === 0 ? 120 : 170,
          connections: arr
            .map((_, j) => (Math.abs(j - idx) === 1 ? `custom_node_${j}` : ''))
            .filter(Boolean),
          status: (idx === 0 ? 'current' : idx === 1 ? 'discovered' : 'locked') as 'current' | 'discovered' | 'locked',
        }))
      : null;

  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    id: generateId(),
    scenarioKey,
    title: isCustom ? 'Reino Forjado' : scenario.title,
    memory,
    hero: {
      name: heroName,
      race: heroRace,
      archetype: heroArchetype,
      background: heroBackground,
      alignment: heroAlignment,
      backstory: heroBackstory,
      presetId: veteran?.presetId || heroPreset.id,
      portraitId: veteran?.portraitId || customOverrides?.portraitId || heroPreset.portraitId,
      portraitUrl: veteran?.portraitUrl || customOverrides?.portraitUrl,
      level: veteran?.level || 1,
      xp: veteran?.xp || 0,
      nextLevelXp: veteran?.nextLevelXp || getNextLevelXp(1),
      hp: maxHp,
      maxHp,
      stats,
      spellSlots: veteran?.spellSlots || startingSpellSlots,
      equipped,
      backpack,
      currency: veteran
        ? { ...veteran.currency }
        : {
            gold: startingGold,
            silver: 5,
            copper: 0,
          },
      conditions: [],
      deathSaves: { successes: 0, failures: 0, stabilized: false },
      proficiencies,
      expertises: veteran?.expertises || customOverrides?.expertises || [],
      originFeat: veteran?.originFeat || customOverrides?.originFeat,
      cantrips: veteran?.cantrips || customOverrides?.cantrips || [],
      level1Spells: veteran?.level1Spells || customOverrides?.level1Spells || [],
      ragesRemaining: veteran?.ragesRemaining ?? startingRages,
      ragesMax: veteran?.ragesMax ?? startingRages,
      rageActive: false,
      rageTurnsLeft: 0,
      secondWindUsed: false,
      classAbility: veteran?.classAbility
        ? { ...veteran.classAbility, charges: veteran.classAbility.maxCharges }
        : {
            id: generateId(),
            ...heroPreset.classAbility,
            charges: heroPreset.classAbility.maxCharges,
          },
      pendingLevelUps: 0,
      appearance: veteran?.appearance || customOverrides?.appearance,
      talentPoints: veteran?.talentPoints ?? 1,
      unlockedTalents: veteran?.unlockedTalents || customOverrides?.unlockedTalents || [],
      classResource: classTree.maxResourceBase,
      maxClassResource: classTree.maxResourceBase,
      stance: 'balanced',
      tempHp: 0,
      title: veteran?.title ?? customOverrides?.title ?? '',
      companionId: null,
      petId: null,
      mountId: null,
      companionAffinity: 0,
      campBuff: null,
    },
    codex: baseCodex,
    quests: scenario.quests.map((q) => ({
      id: generateId(),
      title: q.title,
      description: q.description,
      status: 'ativa',
      xpReward: q.xpReward,
    })),
    npcs: scenario.npcs.map((n) => ({
      id: generateId(),
      ...n,
    })),
    bestiary: [],
    notes: [],
    mapNodes: customNodes || scenario.mapNodes.map((m) => ({ ...m, connections: [...m.connections] })),
    activeEnemy: null,
    pendingCheck: null,
    suggestions: [...scenario.suggestions],
    messages: [
      {
        id: generateId(),
        role: 'dm',
        text: opening,
        timestamp: now,
        isNew: false,
      },
    ],
    rollHistory: [],
    worldTime: 'Tarde',
    weather: scenario.weather,
    turnCount: 0,
    localStage: 'exploration',
    localStageProgress: 0,
    lastActionText: '',
    lastUpdatedAt: now,
    heroFallen: false,
    abilityBuffActive: null,
    difficulty: customOverrides?.difficulty || 'padrao',
    gameMode: 'exploration',
    combatViewMode: 'split',
    reputation: { honra: 50, astucia: 50, compaixao: 50, temor: 20, factions: { guarda: 10, guilda: 0, arcano: 0, sombras: 0 } },
    worldDay: 1,
    decisionsLog: [],
    materials: { ferro_bruto: 2, couro_curtido: 2, erva_vida: 2, madeira_nobre: 1, provisoes: 2 },
    stash: [],
    buyback: [],
    villageInvested: 0,
    loanBalance: 0,
    enemiesDefeated: 0,
    customScenarioMeta: customMeta || {
      stars: scenarioProg.stars,
      biome: scenarioProg.biome,
      bossName: scenarioProg.bossName,
      locations: scenario.mapNodes.map((m) => m.name),
    },
    favoritedMessageIds: [],
    readBookIds: [],
    activeRumors: [],
    discoveredNodeIds: (customNodes || scenario.mapNodes).filter((m) => m.status !== 'locked').map((m) => m.id),
    mapPins: [],
    activeContracts: [],
    trophies: [],
    bossesDefeatedCount: 0,
    runStats: { damageDealt: 0, damageMitigated: 0, turnsPlayed: 0, fumbles: 0, crits: 0 },
  };
}
