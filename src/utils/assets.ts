import type { ArenaBiome, AvatarRaceVisual } from '../types/expansion';
import type { DiceSkinKey, PortraitId, ScenarioKey } from '../types/rpg';

export const assetUrl = (relPath: string): string =>
  `${import.meta.env.BASE_URL}assets/${relPath.replace(/^\/+/, '')}`;

export const TEXTURES = {
  oak: assetUrl('textures/oak-tabletop.jpg'),
  leather: assetUrl('textures/leather-dark.jpg'),
  parchment: assetUrl('textures/parchment-aged.jpg'),
} as const;

export const HOME_BACKDROP = assetUrl('backgrounds/home-tabletop.jpg');

export const SCENARIO_BACKGROUNDS: Record<ScenarioKey, string> = {
  general: assetUrl('backgrounds/scenario-valedor.jpg'),
  tavern: assetUrl('backgrounds/scenario-tavern.jpg'),
  port: assetUrl('backgrounds/scenario-port.jpg'),
  citadel: assetUrl('backgrounds/scenario-citadel.jpg'),
  catacombs: assetUrl('backgrounds/scenario-catacombs.jpg'),
  dragon: assetUrl('backgrounds/scenario-dragon.jpg'),
  eclipse: assetUrl('backgrounds/scenario-eclipse.jpg'),
  custom: assetUrl('backgrounds/home-tabletop.jpg'),
};

export const ARENA_MAPS: Record<ArenaBiome, string> = {
  road: assetUrl('arena/map-road.jpg'),
  citadel: assetUrl('arena/map-citadel.jpg'),
  lava: assetUrl('arena/map-lava.jpg'),
  catacombs: assetUrl('arena/map-catacombs.jpg'),
  tavern: assetUrl('arena/map-tavern.jpg'),
  ship: assetUrl('arena/map-ship.jpg'),
};

export const PORTRAIT_ART = {
  elfArcher: assetUrl('portraits/hero-elf-archer.jpg'),
  elfRanger: assetUrl('portraits/hero-elf-ranger.jpg'),
  humanWarrior: assetUrl('portraits/hero-human-warrior.jpg'),
  humanMage: assetUrl('portraits/hero-human-mage.jpg'),
  rogue: assetUrl('portraits/hero-rogue.jpg'),
  enemyGoblin: assetUrl('portraits/enemy-goblin.jpg'),
  enemyBoss: assetUrl('portraits/enemy-boss.jpg'),
} as const;

export const DICE_ART: Partial<Record<DiceSkinKey, string>> = {
  obsidian: assetUrl('icons/dice-obsidian.jpg'),
};

export function resolveHeroPortraitUrl(
  opts: {
    raceVisual?: AvatarRaceVisual | string;
    archetype?: string;
    portraitId?: PortraitId;
    customUrl?: string;
  } = {},
): string {
  if (opts.customUrl) return opts.customUrl;
  const race = (opts.raceVisual || '').toLowerCase();
  const arch = (opts.archetype || '').toLowerCase();
  const pid = opts.portraitId;

  if (race === 'elfo' || /elfo/.test(arch)) {
    return /arqueir|patrulh|ranger|caçad/.test(arch) || pid === 'archer'
      ? PORTRAIT_ART.elfArcher
      : PORTRAIT_ART.elfRanger;
  }
  if (pid === 'mage' || /maga|mago|feiticeir|brux|clérig|bardo/.test(arch)) {
    return PORTRAIT_ART.humanMage;
  }
  if (pid === 'rogue' || /ladin|assass|duelist|bandid/.test(arch)) {
    return PORTRAIT_ART.rogue;
  }
  if (
    pid === 'knight' ||
    pid === 'paladin' ||
    pid === 'barbarian' ||
    /guerreir|paladin|bárbar|cavaleir/.test(arch)
  ) {
    return PORTRAIT_ART.humanWarrior;
  }
  if (pid === 'archer' || /arqueir|patrulh|ranger/.test(arch)) {
    return PORTRAIT_ART.elfArcher;
  }
  return PORTRAIT_ART.elfRanger;
}

export function resolveEnemyPortraitUrl(name: string, isBoss = false): string {
  const n = name.toLowerCase();
  if (isBoss || /bruto|chefe|senhor|drag|rei|lorde|capit/.test(n)) {
    return PORTRAIT_ART.enemyBoss;
  }
  if (/goblin|orc|criatura|morto|esquelet/.test(n)) {
    return PORTRAIT_ART.enemyGoblin;
  }
  return PORTRAIT_ART.rogue;
}
