/**
 * Official SRD 5.2 Level Advancement, Multiclassing & Multiclass Spellcaster tables (pp. 23-26).
 */

import type { SrdAbility } from './types';

export type SrdClassId =
  | 'barbarian'
  | 'bard'
  | 'cleric'
  | 'druid'
  | 'fighter'
  | 'monk'
  | 'paladin'
  | 'ranger'
  | 'rogue'
  | 'sorcerer'
  | 'warlock'
  | 'wizard';

export interface XpThreshold {
  level: number;
  xp: number;
  pb: number;
}

/** Exact SRD 5.2 Character Advancement table (p. 23). */
export const SRD_XP_TABLE: readonly XpThreshold[] = [
  { level: 1, xp: 0, pb: 2 },
  { level: 2, xp: 300, pb: 2 },
  { level: 3, xp: 900, pb: 2 },
  { level: 4, xp: 2700, pb: 2 },
  { level: 5, xp: 6500, pb: 3 },
  { level: 6, xp: 14000, pb: 3 },
  { level: 7, xp: 23000, pb: 3 },
  { level: 8, xp: 34000, pb: 3 },
  { level: 9, xp: 48000, pb: 4 },
  { level: 10, xp: 64000, pb: 4 },
  { level: 11, xp: 85000, pb: 4 },
  { level: 12, xp: 100000, pb: 4 },
  { level: 13, xp: 120000, pb: 5 },
  { level: 14, xp: 140000, pb: 5 },
  { level: 15, xp: 165000, pb: 5 },
  { level: 16, xp: 195000, pb: 5 },
  { level: 17, xp: 225000, pb: 6 },
  { level: 18, xp: 265000, pb: 6 },
  { level: 19, xp: 305000, pb: 6 },
  { level: 20, xp: 355000, pb: 6 },
] as const;

export function levelFromXp(xp: number): number {
  let lv = 1;
  for (const row of SRD_XP_TABLE) {
    if (xp >= row.xp) lv = row.level;
  }
  return lv;
}

export function xpForLevel(level: number): number {
  const clamped = Math.min(20, Math.max(1, Math.trunc(level)));
  return SRD_XP_TABLE[clamped - 1].xp;
}

/** SRD 5.2 p. 24: 1 Bonus Feat for every 30,000 XP above 355,000 XP. */
export function bonusFeatsAboveLevel20(xp: number): number {
  if (xp <= 355000) return 0;
  return Math.floor((xp - 355000) / 30000);
}

/** Exact SRD 5.2 Fixed Hit Points by Hit Die (p. 23). */
export const FIXED_HP_BY_DIE: Record<6 | 8 | 10 | 12, number> = {
  6: 4,
  8: 5,
  10: 6,
  12: 7,
};

export const CLASS_HIT_DIE: Record<SrdClassId, 6 | 8 | 10 | 12> = {
  barbarian: 12,
  bard: 8,
  cleric: 8,
  druid: 8,
  fighter: 10,
  monk: 8,
  paladin: 10,
  ranger: 10,
  rogue: 8,
  sorcerer: 6,
  warlock: 8,
  wizard: 6,
};

/** Exact SRD 5.2 Multiclassing Ability Score Prerequisites (p. 24). */
export const MULTICLASS_PREREQUISITES: Record<
  SrdClassId,
  { abilities: SrdAbility[]; mode: 'all' | 'any'; minScore: number }
> = {
  barbarian: { abilities: ['STR'], mode: 'all', minScore: 13 },
  bard: { abilities: ['CHA'], mode: 'all', minScore: 13 },
  cleric: { abilities: ['WIS'], mode: 'all', minScore: 13 },
  druid: { abilities: ['WIS'], mode: 'all', minScore: 13 },
  fighter: { abilities: ['STR', 'DEX'], mode: 'any', minScore: 13 },
  monk: { abilities: ['DEX', 'WIS'], mode: 'all', minScore: 13 },
  paladin: { abilities: ['STR', 'CHA'], mode: 'all', minScore: 13 },
  ranger: { abilities: ['DEX', 'WIS'], mode: 'all', minScore: 13 },
  rogue: { abilities: ['DEX'], mode: 'all', minScore: 13 },
  sorcerer: { abilities: ['CHA'], mode: 'all', minScore: 13 },
  warlock: { abilities: ['CHA'], mode: 'all', minScore: 13 },
  wizard: { abilities: ['INT'], mode: 'all', minScore: 13 },
};

/** Partial proficiencies gained when multiclassing INTO a class (SRD 5.2 pp. 28-82). */
export const MULTICLASS_PROFICIENCIES: Record<SrdClassId, string[]> = {
  barbarian: ['Martial weapons', 'Shields'],
  bard: ['Light armor', '1 skill of choice', '1 Musical Instrument'],
  cleric: ['Light armor', 'Medium armor', 'Shields'],
  druid: ['Light armor', 'Shields'],
  fighter: ['Light armor', 'Medium armor', 'Martial weapons', 'Shields'],
  monk: ['Simple weapons', 'Martial weapons with Light property'],
  paladin: ['Light armor', 'Medium armor', 'Martial weapons', 'Shields'],
  ranger: ['Light armor', 'Medium armor', 'Martial weapons', 'Shields', '1 skill from Ranger list'],
  rogue: ['Light armor', '1 skill from Rogue list', "Thieves' Tools"],
  sorcerer: [],
  warlock: ['Light armor'],
  wizard: [],
};

/**
 * Exact SRD 5.2 Multiclass Spellcaster: Spell Slots per Spell Level (p. 26).
 * Indexed by effective caster level 1..20, returning [L1, L2, L3, L4, L5, L6, L7, L8, L9].
 */
export const MULTICLASS_SPELL_SLOTS: Record<number, readonly [number, number, number, number, number, number, number, number, number]> = {
  1: [2, 0, 0, 0, 0, 0, 0, 0, 0],
  2: [3, 0, 0, 0, 0, 0, 0, 0, 0],
  3: [4, 2, 0, 0, 0, 0, 0, 0, 0],
  4: [4, 3, 0, 0, 0, 0, 0, 0, 0],
  5: [4, 3, 2, 0, 0, 0, 0, 0, 0],
  6: [4, 3, 3, 0, 0, 0, 0, 0, 0],
  7: [4, 3, 3, 1, 0, 0, 0, 0, 0],
  8: [4, 3, 3, 2, 0, 0, 0, 0, 0],
  9: [4, 3, 3, 3, 1, 0, 0, 0, 0],
  10: [4, 3, 3, 3, 2, 0, 0, 0, 0],
  11: [4, 3, 3, 3, 2, 1, 0, 0, 0],
  12: [4, 3, 3, 3, 2, 1, 0, 0, 0],
  13: [4, 3, 3, 3, 2, 1, 1, 0, 0],
  14: [4, 3, 3, 3, 2, 1, 1, 0, 0],
  15: [4, 3, 3, 3, 2, 1, 1, 1, 0],
  16: [4, 3, 3, 3, 2, 1, 1, 1, 0],
  17: [4, 3, 3, 3, 2, 1, 1, 1, 1],
  18: [4, 3, 3, 3, 3, 1, 1, 1, 1],
  19: [4, 3, 3, 3, 3, 2, 1, 1, 1],
  20: [4, 3, 3, 3, 3, 2, 2, 1, 1],
};

const FULL_CASTERS = new Set<SrdClassId>(['bard', 'cleric', 'druid', 'sorcerer', 'wizard']);
const HALF_CASTERS = new Set<SrdClassId>(['paladin', 'ranger']);

export function getEffectiveCasterLevel(classLevels: Partial<Record<SrdClassId, number>>): number {
  let full = 0;
  let half = 0;
  for (const [cid, lv] of Object.entries(classLevels) as Array<[SrdClassId, number]>) {
    if (!lv || lv <= 0) continue;
    if (FULL_CASTERS.has(cid)) full += lv;
    else if (HALF_CASTERS.has(cid)) half += lv;
  }
  // SRD 5.2 p. 25: Add all full caster levels + half Paladin/Ranger levels (round UP).
  return Math.min(20, full + Math.ceil(half / 2));
}

export function getPactMagicSlots(warlockLevel: number): { slots: number; slotLevel: number } {
  if (warlockLevel <= 0) return { slots: 0, slotLevel: 0 };
  const slots = warlockLevel >= 17 ? 4 : warlockLevel >= 11 ? 3 : warlockLevel >= 2 ? 2 : 1;
  const slotLevel = warlockLevel >= 9 ? 5 : warlockLevel >= 7 ? 4 : warlockLevel >= 5 ? 3 : warlockLevel >= 3 ? 2 : 1;
  return { slots, slotLevel };
}

export function computeMulticlassSpellSlots(classLevels: Partial<Record<SrdClassId, number>>): {
  effectiveCasterLevel: number;
  spellSlots: readonly number[];
  pactMagic: { slots: number; slotLevel: number };
} {
  const effectiveCasterLevel = getEffectiveCasterLevel(classLevels);
  const spellSlots =
    effectiveCasterLevel > 0 ? MULTICLASS_SPELL_SLOTS[effectiveCasterLevel] : [0, 0, 0, 0, 0, 0, 0, 0, 0];
  const pactMagic = getPactMagicSlots(classLevels.warlock ?? 0);
  return { effectiveCasterLevel, spellSlots, pactMagic };
}

/** Hit Dice pool grouped by die size across multiclass levels (SRD 5.2 p. 25). */
export function computeHitDicePool(
  classLevels: Partial<Record<SrdClassId, number>>,
): Record<6 | 8 | 10 | 12, number> {
  const pool: Record<6 | 8 | 10 | 12, number> = { 6: 0, 8: 0, 10: 0, 12: 0 };
  for (const [cid, lv] of Object.entries(classLevels) as Array<[SrdClassId, number]>) {
    if (!lv || lv <= 0) continue;
    pool[CLASS_HIT_DIE[cid]] += lv;
  }
  return pool;
}

/** Verify SRD 5.2 multiclass prerequisites for BOTH current classes and target new class. */
export function meetsClassPrereq(
  classId: SrdClassId,
  abilities: Record<SrdAbility, number>,
): boolean {
  const req = MULTICLASS_PREREQUISITES[classId];
  if (req.mode === 'all') {
    return req.abilities.every((ab) => abilities[ab] >= req.minScore);
  }
  return req.abilities.some((ab) => abilities[ab] >= req.minScore);
}

export function canMulticlassInto(
  currentClasses: Partial<Record<SrdClassId, number>>,
  targetClass: SrdClassId,
  abilities: Record<SrdAbility, number>,
): { allowed: boolean; missing: string[] } {
  const missing: string[] = [];
  for (const [cid, lv] of Object.entries(currentClasses) as Array<[SrdClassId, number]>) {
    if (lv > 0 && !meetsClassPrereq(cid, abilities)) {
      const req = MULTICLASS_PREREQUISITES[cid];
      missing.push(`Classe atual ${cid}: requer ${req.abilities.join(req.mode === 'all' ? ' e ' : ' ou ')} ${req.minScore}+`);
    }
  }
  if (!meetsClassPrereq(targetClass, abilities)) {
    const req = MULTICLASS_PREREQUISITES[targetClass];
    missing.push(`Nova classe ${targetClass}: requer ${req.abilities.join(req.mode === 'all' ? ' e ' : ' ou ')} ${req.minScore}+`);
  }
  return { allowed: missing.length === 0, missing };
}

/** SRD 5.2 p. 25: Extra Attack does not stack (except Fighter's Two/Three Extra Attacks). */
export function computeMaxAttacksFromAction(
  classLevels: Partial<Record<SrdClassId, number>>,
): number {
  const fighterLv = classLevels.fighter ?? 0;
  if (fighterLv >= 20) return 4;
  if (fighterLv >= 11) return 3;
  const hasExtra =
    fighterLv >= 5 ||
    (classLevels.barbarian ?? 0) >= 5 ||
    (classLevels.monk ?? 0) >= 5 ||
    (classLevels.paladin ?? 0) >= 5 ||
    (classLevels.ranger ?? 0) >= 5;
  return hasExtra ? 2 : 1;
}

/** SRD 5.2 p. 25: Alternate Base AC formulas don't stack; pick best single formula. */
export function selectBestBaseAcFormula(
  formulas: Array<{ label: string; ac: number }>,
): { label: string; ac: number } {
  return formulas.reduce((best, cur) => (cur.ac > best.ac ? cur : best), {
    label: 'Padrão (10 + DES)',
    ac: 10,
  });
}
