import type { ArenaBiome, AvatarRaceVisual } from '../types/expansion';
import type { DiceSkinKey, PortraitId, ScenarioKey } from '../types/rpg';

export const assetUrl = (relPath: string): string =>
  `${import.meta.env.BASE_URL}assets/${relPath.replace(/^\/+/, '')}`;

export const TEXTURES = {
  oak: assetUrl('textures/oak-tabletop.jpg'),
  leather: assetUrl('textures/leather-dark.jpg'),
  parchment: assetUrl('textures/parchment-aged.jpg'),
} as const;

export const HOME_BACKDROP = assetUrl('backgrounds/home-hero-wide.jpg');

export const SCENARIO_BACKGROUNDS: Record<ScenarioKey, string> = {
  general: assetUrl('backgrounds/scenario-valedor.jpg'),
  tavern: assetUrl('backgrounds/scenario-tavern.jpg'),
  port: assetUrl('backgrounds/scenario-port.jpg'),
  citadel: assetUrl('backgrounds/scenario-citadel.jpg'),
  catacombs: assetUrl('backgrounds/scenario-catacombs.jpg'),
  dragon: assetUrl('backgrounds/scenario-dragon.jpg'),
  eclipse: assetUrl('backgrounds/scenario-eclipse.jpg'),
  custom: assetUrl('backgrounds/scenario-custom.jpg'),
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
  dwarfMage: assetUrl('portraits/hero-dwarf-mage.jpg'),
  dwarfWarrior: assetUrl('portraits/hero-dwarf-warrior.jpg'),
  orcBarbarian: assetUrl('portraits/hero-orc-barbarian.jpg'),
  dragonborn: assetUrl('portraits/hero-dragonborn.jpg'),
  tiefling: assetUrl('portraits/hero-tiefling.jpg'),
  clericBard: assetUrl('portraits/hero-cleric-bard.jpg'),
  enemyGoblin: assetUrl('portraits/enemy-goblin.jpg'),
  enemyBoss: assetUrl('portraits/enemy-boss.jpg'),
  enemyCorsair: assetUrl('portraits/enemy-corsair.jpg'),
  enemyArcher: assetUrl('portraits/enemy-archer.jpg'),
  enemyUndead: assetUrl('portraits/enemy-undead.jpg'),
  enemyBeast: assetUrl('portraits/enemy-beast.jpg'),
} as const;

export const DICE_ART: Record<DiceSkinKey, string> = {
  obsidian: assetUrl('dice/obsidiana-classica.webp'),
  steel: assetUrl('dice/aco-forjado.webp'),
  ivory: assetUrl('dice/marfim-real.webp'),
  arcane: assetUrl('dice/cristal-arcano.webp'),
  bone: assetUrl('dice/osso-antigo.webp'),
  ruby: assetUrl('dice/rubi-draconico.webp'),
  emerald: assetUrl('dice/esmeralda-elfica.webp'),
  celestial: assetUrl('dice/ouro-celestial.webp'),
  shattered: assetUrl('dice/dado-destino-partido.webp'),
  luckyGold: assetUrl('dice/dado-dourado-sorte.webp'),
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

  // Species-first dark-fantasy oil-painting matching (handles meio-orc, orc, anao before portraitId!)
  if (race.includes('orc') || /meio-orc|\borc\b/.test(arch)) {
    return PORTRAIT_ART.orcBarbarian;
  }
  if (race === 'anao' || /an[aã]o/.test(arch)) {
    return pid === 'mage' || /mago|maga|feiticeir|brux|cl[eé]rig|druida/.test(arch)
      ? PORTRAIT_ART.dwarfMage
      : PORTRAIT_ART.dwarfWarrior;
  }
  if (race === 'draconato' || /draconat/.test(arch)) {
    return PORTRAIT_ART.dragonborn;
  }
  if (race === 'tiefling' || /tiefling/.test(arch)) {
    return PORTRAIT_ART.tiefling;
  }
  if (race === 'elfo' || /elfo/.test(arch)) {
    return /arqueir|patrulh|ranger|caçad/.test(arch) || pid === 'archer'
      ? PORTRAIT_ART.elfArcher
      : PORTRAIT_ART.elfRanger;
  }
  if (pid === 'cleric' || /cl[eé]rig|curandeir|sacerdot|druida/.test(arch)) {
    return PORTRAIT_ART.clericBard;
  }
  if (pid === 'bard' || /bardo|menestrel/.test(arch)) {
    return PORTRAIT_ART.tiefling;
  }
  if (pid === 'barbarian' || /b[aá]rbar|berserk/.test(arch)) {
    return PORTRAIT_ART.orcBarbarian;
  }
  if (pid === 'mage' || /maga|mago|feiticeir|brux/.test(arch)) {
    return PORTRAIT_ART.humanMage;
  }
  if (pid === 'rogue' || /ladin|assass|duelist|bandid/.test(arch)) {
    return PORTRAIT_ART.rogue;
  }
  if (
    pid === 'knight' ||
    pid === 'paladin' ||
    /guerreir|paladin|cavaleir/.test(arch)
  ) {
    return PORTRAIT_ART.humanWarrior;
  }
  if (pid === 'archer' || /arqueir|patrulh|ranger/.test(arch)) {
    return PORTRAIT_ART.elfArcher;
  }
  return PORTRAIT_ART.elfRanger;
}

export function classifyEnemyKind(name: string): 'beast' | 'undead' | 'dragon' | 'humanoid' {
  const n = name.toLowerCase();
  if (/drag[aã]o|dracon|wyvern|serpe/.test(n)) return 'dragon';
  if (/lobo|urso|fera|aranha|javali|cobra|c[aã]o|felino|pantera|tigre|corvo|morcego/.test(n)) {
    return 'beast';
  }
  if (/esquelet|morto|zumbi|lich|espectro|fantasma|wight|vampir|m[uú]mia/.test(n)) {
    return 'undead';
  }
  return 'humanoid';
}

export function resolveEnemyPortraitUrl(name: string, isBoss = false): string {
  const n = name.toLowerCase();
  const kind = classifyEnemyKind(name);
  if (kind === 'beast') return PORTRAIT_ART.enemyBeast;
  if (isBoss || /chefe|senhor|drag|rei|lorde|capit|ignis|golem/.test(n)) {
    return PORTRAIT_ART.enemyBoss;
  }
  if (kind === 'undead') return PORTRAIT_ART.enemyUndead;
  if (/bucaneir|cors[aá]ri|pirata|marujo/.test(n)) {
    return PORTRAIT_ART.enemyCorsair;
  }
  if (/atirad|arqueir|besteir|batedor|franco/.test(n)) {
    return PORTRAIT_ART.enemyArcher;
  }
  if (/goblin|orc|kobold|criatura/.test(n)) {
    return PORTRAIT_ART.enemyGoblin;
  }
  return PORTRAIT_ART.enemyCorsair;
}
