import type { ArenaBiome, DifficultyMode } from '../types/expansion';

export interface ScenarioProgressionDef {
  key: string;
  order: number;
  stars: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  recommendedLevel: number;
  dcMult: number;
  enemyHpMult: number;
  unlockSkin: string;
  unlockSkinLabel: string;
  biome: ArenaBiome;
  requiredCompletions?: number;
  bossName: string;
  bossTitle: string;
  chapterTitle: string;
}

export const SCENARIO_PROGRESSION: Record<string, ScenarioProgressionDef> = {
  general: {
    key: 'general',
    order: 1,
    stars: 1,
    recommendedLevel: 1,
    dcMult: 1,
    enemyHpMult: 1,
    unlockSkin: 'steel',
    unlockSkinLabel: 'Aço Forjado',
    biome: 'road',
    bossName: 'Capitão Malakor da Torre',
    bossTitle: 'O Corsário da Estrada Real',
    chapterTitle: 'Ato I — Estrada Real de Valedor',
  },
  tavern: {
    key: 'tavern',
    order: 2,
    stars: 2,
    recommendedLevel: 2,
    dcMult: 1.05,
    enemyHpMult: 1.15,
    unlockSkin: 'ivory',
    unlockSkinLabel: 'Marfim Real',
    biome: 'tavern',
    bossName: 'Corvo Vermelho',
    bossTitle: 'Lâmina Oculta da Estalagem',
    chapterTitle: 'Ato II — Taverna da Névoa Rubra',
  },
  port: {
    key: 'port',
    order: 3,
    stars: 3,
    recommendedLevel: 3,
    dcMult: 1.1,
    enemyHpMult: 1.25,
    unlockSkin: 'emerald',
    unlockSkinLabel: 'Esmeralda Élfica',
    biome: 'ship',
    bossName: 'Capitão Draven Barba-de-Ferro',
    bossTitle: 'Senhor da Maré Negra',
    chapterTitle: 'Ato III — Porto dos Corsários',
  },
  citadel: {
    key: 'citadel',
    order: 4,
    stars: 3,
    recommendedLevel: 4,
    dcMult: 1.15,
    enemyHpMult: 1.35,
    unlockSkin: 'arcane',
    unlockSkinLabel: 'Cristal Arcano',
    biome: 'citadel',
    bossName: 'Guardião Astral de Obsidiana',
    bossTitle: 'Vigia das Estrelas Apagadas',
    chapterTitle: 'Ato IV — A Cidadela Sem Estrelas',
  },
  catacombs: {
    key: 'catacombs',
    order: 5,
    stars: 4,
    recommendedLevel: 5,
    dcMult: 1.2,
    enemyHpMult: 1.5,
    unlockSkin: 'bone',
    unlockSkinLabel: 'Osso Antigo',
    biome: 'catacombs',
    bossName: 'O Rei Sem Coroa',
    bossTitle: 'Soberano das Cinzas Eternas',
    chapterTitle: 'Ato V — Catacumbas do Rei Sem Coroa',
  },
  dragon: {
    key: 'dragon',
    order: 6,
    stars: 5,
    recommendedLevel: 6,
    dcMult: 1.28,
    enemyHpMult: 1.7,
    unlockSkin: 'ruby',
    unlockSkinLabel: 'Rubi Dracônico',
    biome: 'lava',
    bossName: 'Ignis, o Jovem Wyrm',
    bossTitle: 'Tirano do Monte Brasa',
    chapterTitle: 'Ato VI — O Tesouro de Ignis',
  },
  eclipse: {
    key: 'eclipse',
    order: 7,
    stars: 7,
    recommendedLevel: 8,
    dcMult: 1.4,
    enemyHpMult: 2.1,
    unlockSkin: 'celestial',
    unlockSkinLabel: 'Ouro Celestial',
    biome: 'citadel',
    requiredCompletions: 3,
    bossName: 'Arconte do Eclipse',
    bossTitle: 'Devorador de Constelações',
    chapterTitle: 'Endgame — Abismo do Eclipse',
  },
  custom: {
    key: 'custom',
    order: 8,
    stars: 2,
    recommendedLevel: 1,
    dcMult: 1,
    enemyHpMult: 1,
    unlockSkin: 'obsidian',
    unlockSkinLabel: 'Recompensa Livre / Crônica Personalizada',
    biome: 'road',
    bossName: 'Senhor das Sombras',
    bossTitle: 'Regente do Reino Forjado',
    chapterTitle: 'Crônica Autoral',
  },
};

export const DIFFICULTY_MODIFIERS: Record<
  DifficultyMode,
  {
    label: string;
    desc: string;
    enemyHpMult: number;
    dcBonus: number;
    xpMult: number;
    goldMult: number;
    permadeath: boolean;
  }
> = {
  historia: {
    label: 'História',
    desc: 'Foco narrativo: inimigos mais leves (-25% PV) e CD -1.',
    enemyHpMult: 0.75,
    dcBonus: -1,
    xpMult: 0.9,
    goldMult: 0.9,
    permadeath: false,
  },
  padrao: {
    label: 'Padrão',
    desc: 'Experiência equilibrada D20 clássica.',
    enemyHpMult: 1,
    dcBonus: 0,
    xpMult: 1,
    goldMult: 1,
    permadeath: false,
  },
  tatico: {
    label: 'Tático',
    desc: 'Inimigos +30% PV, CD +2, recompensas +30%.',
    enemyHpMult: 1.3,
    dcBonus: 2,
    xpMult: 1.3,
    goldMult: 1.3,
    permadeath: false,
  },
  pesadelo: {
    label: 'Pesadelo',
    desc: 'Morte Permanente! Inimigos +60% PV, CD +3, recompensas +60%.',
    enemyHpMult: 1.6,
    dcBonus: 3,
    xpMult: 1.6,
    goldMult: 1.6,
    permadeath: true,
  },
};

export interface SkinUnlockInfo {
  key: string;
  label: string;
  unlockHint: string;
  particleColor: string;
  particleStyle: 'gold' | 'fire' | 'runes' | 'leaves' | 'prism' | 'ash' | 'steel';
  soundPitch: number;
}

export const DICE_SKIN_UNLOCKS: Record<string, SkinUnlockInfo> = {
  obsidian: {
    key: 'obsidian',
    label: 'Obsidiana Clássica',
    unlockHint: 'Skin inicial desbloqueada por padrão.',
    particleColor: '#e3b34c',
    particleStyle: 'gold',
    soundPitch: 1,
  },
  steel: {
    key: 'steel',
    label: 'Aço Forjado',
    unlockHint: 'Conclua o Cenário 1: Estrada Real de Valedor.',
    particleColor: '#d6dde5',
    particleStyle: 'steel',
    soundPitch: 1.35,
  },
  ivory: {
    key: 'ivory',
    label: 'Marfim Real',
    unlockHint: 'Conclua o Cenário 2: Taverna da Névoa Rubra.',
    particleColor: '#f6ecd4',
    particleStyle: 'gold',
    soundPitch: 1.15,
  },
  emerald: {
    key: 'emerald',
    label: 'Esmeralda Élfica',
    unlockHint: 'Conclua o Cenário 3: Porto dos Corsários.',
    particleColor: '#7be8ad',
    particleStyle: 'leaves',
    soundPitch: 1.25,
  },
  arcane: {
    key: 'arcane',
    label: 'Cristal Arcano',
    unlockHint: 'Conclua o Cenário 4: A Cidadela Sem Estrelas.',
    particleColor: '#7ee6ff',
    particleStyle: 'runes',
    soundPitch: 1.55,
  },
  bone: {
    key: 'bone',
    label: 'Osso Antigo',
    unlockHint: 'Conclua o Cenário 5: Catacumbas do Rei Sem Coroa.',
    particleColor: '#d9ccb2',
    particleStyle: 'ash',
    soundPitch: 0.78,
  },
  ruby: {
    key: 'ruby',
    label: 'Rubi Dracônico',
    unlockHint: 'Conclua o Cenário 6: O Tesouro de Ignis.',
    particleColor: '#ff7043',
    particleStyle: 'fire',
    soundPitch: 0.9,
  },
  celestial: {
    key: 'celestial',
    label: 'Ouro Celestial',
    unlockHint: 'Conclua o Endgame: Abismo do Eclipse.',
    particleColor: '#ffe082',
    particleStyle: 'prism',
    soundPitch: 1.65,
  },
  shattered: {
    key: 'shattered',
    label: 'Dado do Destino Partido',
    unlockHint: 'Segredo: sobreviva a 3 falhas críticas (1 natural) na mesma campanha.',
    particleColor: '#e05656',
    particleStyle: 'ash',
    soundPitch: 0.7,
  },
  luckyGold: {
    key: 'luckyGold',
    label: 'Dado Dourado da Sorte',
    unlockHint: 'Segredo: role 5 sucessos críticos (20 natural).',
    particleColor: '#ffd54f',
    particleStyle: 'prism',
    soundPitch: 1.72,
  },
};

export function renderStars(count: number): string {
  const clamped = Math.min(5, count);
  return `${'★'.repeat(clamped)}${'☆'.repeat(Math.max(0, 5 - clamped))}${count > 5 ? '+' : ''}`;
}
