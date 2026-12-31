import { ACHIEVEMENTS_CATALOG } from '../data/achievements';
import { SCENARIO_PROGRESSION } from '../data/scenariosMeta';
import type {
  CharacterAppearance,
  DifficultyMode,
  HallOfFameEntry,
  MetaProfile,
  PortraitFrameKey,
} from '../types/expansion';
import type { StatKey } from '../types/rpg';
import { generateId } from '../utils/id';

export const META_STORAGE_KEY = 'cronicas_d20_meta_profile_v1';

export function createDefaultMetaProfile(): MetaProfile {
  return {
    unlockedSkins: ['obsidian'],
    completedScenarios: [],
    bestDifficultyByScenario: {},
    unlockedAchievements: [],
    achievementProgress: {},
    hallOfFame: [],
    unlockedTitles: ['o Viajante'],
    unlockedFrames: ['bronze'],
    unlockedEndings: [],
    stats: {
      totalD20Rolled: 0,
      totalCrits: 0,
      totalFumbles: 0,
      totalDamageDealt: 0,
      totalGoldEarned: 0,
      enemiesSlain: 0,
      playTimeSeconds: 0,
      bossesDefeated: 0,
    },
    villageLevel: 1,
    tutorialChecklist: {
      createHero: false,
      firstRoll: false,
      equipItem: false,
      winBattle: false,
      unlockTalent: false,
    },
    dismissedHints: [],
  };
}

export function loadMetaProfile(): MetaProfile {
  try {
    const raw = localStorage.getItem(META_STORAGE_KEY);
    if (!raw) return createDefaultMetaProfile();
    const parsed = JSON.parse(raw) as Partial<MetaProfile>;
    const def = createDefaultMetaProfile();
    const unlockedSkins = Array.isArray(parsed.unlockedSkins)
      ? Array.from(new Set(['obsidian', ...parsed.unlockedSkins]))
      : ['obsidian'];
    return {
      ...def,
      ...parsed,
      unlockedSkins,
      unlockedFrames: Array.isArray(parsed.unlockedFrames)
        ? Array.from(new Set<PortraitFrameKey>(['bronze', ...parsed.unlockedFrames]))
        : ['bronze'],
      stats: { ...def.stats, ...(parsed.stats || {}) },
      tutorialChecklist: { ...def.tutorialChecklist, ...(parsed.tutorialChecklist || {}) },
    };
  } catch {
    return createDefaultMetaProfile();
  }
}

export function saveMetaProfile(profile: MetaProfile): void {
  try {
    localStorage.setItem(META_STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // ignore quota errors
  }
}

export function isSkinUnlocked(profile: MetaProfile, skinKey: string): boolean {
  return skinKey === 'obsidian' || profile.unlockedSkins.includes(skinKey);
}

export function isScenarioUnlocked(profile: MetaProfile, scenarioKey: string): boolean {
  const meta = SCENARIO_PROGRESSION[scenarioKey];
  if (!meta?.requiredCompletions) return true;
  return profile.completedScenarios.length >= meta.requiredCompletions;
}

const DIFF_ORDER: Record<DifficultyMode, number> = {
  historia: 1,
  padrao: 2,
  tatico: 3,
  pesadelo: 4,
};

export interface MetaUpdateOutcome {
  profile: MetaProfile;
  newlyUnlockedSkins: string[];
  newlyUnlockedAchievements: string[];
}

export function evaluateAchievements(profile: MetaProfile): MetaUpdateOutcome {
  const next: MetaProfile = {
    ...profile,
    unlockedAchievements: [...profile.unlockedAchievements],
    unlockedSkins: [...profile.unlockedSkins],
    unlockedTitles: [...profile.unlockedTitles],
    unlockedFrames: [...profile.unlockedFrames],
    achievementProgress: { ...profile.achievementProgress },
  };
  const newlyUnlockedAchievements: string[] = [];
  const newlyUnlockedSkins: string[] = [];

  for (const ach of ACHIEVEMENTS_CATALOG) {
    if (next.unlockedAchievements.includes(ach.id)) continue;
    const progress = next.achievementProgress[ach.id] || 0;
    if (progress >= ach.target) {
      next.unlockedAchievements.push(ach.id);
      newlyUnlockedAchievements.push(ach.name);
      if (ach.titleReward && !next.unlockedTitles.includes(ach.titleReward)) {
        next.unlockedTitles.push(ach.titleReward);
      }
      if (ach.skinUnlock && !next.unlockedSkins.includes(ach.skinUnlock)) {
        next.unlockedSkins.push(ach.skinUnlock);
        newlyUnlockedSkins.push(ach.skinUnlock);
      }
      if (ach.frameUnlock && !next.unlockedFrames.includes(ach.frameUnlock)) {
        next.unlockedFrames.push(ach.frameUnlock);
      }
    }
  }

  return { profile: next, newlyUnlockedSkins, newlyUnlockedAchievements };
}

export function recordScenarioVictory(
  profile: MetaProfile,
  scenarioKey: string,
  difficulty: DifficultyMode,
  heroEntry: Omit<HallOfFameEntry, 'id' | 'finishedAt' | 'outcome'>,
): MetaUpdateOutcome {
  const next: MetaProfile = {
    ...profile,
    completedScenarios: Array.from(new Set([...profile.completedScenarios, scenarioKey])),
    unlockedSkins: [...profile.unlockedSkins],
    bestDifficultyByScenario: { ...profile.bestDifficultyByScenario },
    hallOfFame: [
      { ...heroEntry, id: generateId(), outcome: 'vitoria' as const, finishedAt: Date.now() },
      ...profile.hallOfFame,
    ].slice(0, 40),
    achievementProgress: { ...profile.achievementProgress },
    unlockedEndings: heroEntry.endingType
      ? Array.from(new Set([...profile.unlockedEndings, heroEntry.endingType]))
      : [...profile.unlockedEndings],
  };

  const prevBest = next.bestDifficultyByScenario[scenarioKey];
  if (!prevBest || DIFF_ORDER[difficulty] > DIFF_ORDER[prevBest]) {
    next.bestDifficultyByScenario[scenarioKey] = difficulty;
  }

  const meta = SCENARIO_PROGRESSION[scenarioKey];
  const newlyUnlockedSkins: string[] = [];
  if (meta?.unlockSkin && !next.unlockedSkins.includes(meta.unlockSkin)) {
    next.unlockedSkins.push(meta.unlockSkin);
    newlyUnlockedSkins.push(meta.unlockSkin);
  }

  const winKeyMap: Record<string, string> = {
    general: 'win_road',
    tavern: 'win_tavern',
    port: 'win_port',
    citadel: 'win_citadel',
    catacombs: 'win_catacombs',
    dragon: 'win_dragon',
    eclipse: 'win_eclipse',
  };
  if (winKeyMap[scenarioKey]) {
    next.achievementProgress[winKeyMap[scenarioKey]] = 1;
  }
  if (difficulty === 'pesadelo') {
    next.achievementProgress.nightmare_win = 1;
  }

  const evalRes = evaluateAchievements(next);
  return {
    profile: evalRes.profile,
    newlyUnlockedSkins: Array.from(new Set([...newlyUnlockedSkins, ...evalRes.newlyUnlockedSkins])),
    newlyUnlockedAchievements: evalRes.newlyUnlockedAchievements,
  };
}

export function incrementAchievementProgress(
  profile: MetaProfile,
  id: string,
  amount = 1,
): MetaUpdateOutcome {
  const next: MetaProfile = {
    ...profile,
    achievementProgress: {
      ...profile.achievementProgress,
      [id]: (profile.achievementProgress[id] || 0) + amount,
    },
  };
  return evaluateAchievements(next);
}

export interface ShareableHeroBuild {
  name: string;
  race: string;
  archetype: string;
  presetId: string;
  stats: Record<StatKey, number>;
  talents: string[];
  appearance?: Partial<CharacterAppearance>;
}

export function encodeHeroBuildCode(build: ShareableHeroBuild): string {
  try {
    const json = JSON.stringify(build);
    const b64 = btoa(unescape(encodeURIComponent(json)));
    return `CD20-${b64}`;
  } catch {
    return '';
  }
}

export function decodeHeroBuildCode(code: string): ShareableHeroBuild | null {
  try {
    const trimmed = code.trim();
    if (!trimmed.startsWith('CD20-')) return null;
    const json = decodeURIComponent(escape(atob(trimmed.slice(5))));
    const parsed = JSON.parse(json) as ShareableHeroBuild;
    if (!parsed?.name || !parsed?.stats) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function exportFullProfileJson(profile: MetaProfile): string {
  return JSON.stringify({ format: 'cronicas-d20-meta', version: 1, profile }, null, 2);
}

export function importFullProfileJson(raw: string): MetaProfile | null {
  try {
    const parsed = JSON.parse(raw) as { format?: string; profile?: Partial<MetaProfile> };
    if (parsed.format !== 'cronicas-d20-meta' || !parsed.profile) return null;
    const def = createDefaultMetaProfile();
    return {
      ...def,
      ...parsed.profile,
      unlockedSkins: Array.from(new Set(['obsidian', ...(parsed.profile.unlockedSkins || [])])),
      stats: { ...def.stats, ...(parsed.profile.stats || {}) },
    };
  } catch {
    return null;
  }
}
