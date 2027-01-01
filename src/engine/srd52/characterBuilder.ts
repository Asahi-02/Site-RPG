/**
 * SRD 5.2 Character Creation & Level Advancement Engine (pp. 19-26, 83-88).
 */

import {
  CLASS_HIT_DIE,
  FIXED_HP_BY_DIE,
  type SrdClassId,
} from '../../data/srd52/progression';
import { getSpeciesById } from '../../data/srd52/origins';
import type { SrdAbility } from '../../data/srd52/types';
import { abilityMod, rollSingleDie } from './math';

/** Official SRD 5.2 Point Cost table (p. 21). */
export const SRD_POINT_COST: Record<number, number> = {
  8: 0,
  9: 1,
  10: 2,
  11: 3,
  12: 4,
  13: 5,
  14: 7,
  15: 9,
};

export const SRD_POINT_BUY_BUDGET = 27;

/** Exact SRD 5.2 Standard Array by Class (p. 21). */
export const SRD_STANDARD_ARRAY_BY_CLASS: Record<SrdClassId, Record<SrdAbility, number>> = {
  barbarian: { STR: 15, DEX: 13, CON: 14, INT: 10, WIS: 12, CHA: 8 },
  bard: { STR: 8, DEX: 14, CON: 12, INT: 13, WIS: 10, CHA: 15 },
  cleric: { STR: 14, DEX: 8, CON: 13, INT: 10, WIS: 15, CHA: 12 },
  druid: { STR: 8, DEX: 12, CON: 14, INT: 13, WIS: 15, CHA: 10 },
  fighter: { STR: 15, DEX: 14, CON: 13, INT: 8, WIS: 10, CHA: 12 },
  monk: { STR: 12, DEX: 15, CON: 13, INT: 10, WIS: 14, CHA: 8 },
  paladin: { STR: 15, DEX: 10, CON: 13, INT: 8, WIS: 12, CHA: 14 },
  ranger: { STR: 12, DEX: 15, CON: 13, INT: 8, WIS: 14, CHA: 10 },
  rogue: { STR: 12, DEX: 15, CON: 13, INT: 14, WIS: 10, CHA: 8 },
  sorcerer: { STR: 10, DEX: 13, CON: 14, INT: 8, WIS: 12, CHA: 15 },
  warlock: { STR: 8, DEX: 14, CON: 13, INT: 12, WIS: 10, CHA: 15 },
  wizard: { STR: 8, DEX: 12, CON: 13, INT: 15, WIS: 14, CHA: 10 },
};

export function computePointBuySpent(scores: Record<SrdAbility, number>): {
  spent: number;
  remaining: number;
  valid: boolean;
} {
  let spent = 0;
  let inRange = true;
  for (const val of Object.values(scores)) {
    if (val < 8 || val > 15 || !Number.isInteger(val)) {
      inRange = false;
      continue;
    }
    spent += SRD_POINT_COST[val];
  }
  const remaining = SRD_POINT_BUY_BUDGET - spent;
  return { spent, remaining, valid: inRange && remaining >= 0 };
}

/** Roll 4d6 drop lowest once, returning sorted dice and sum of highest 3. */
export function roll4d6DropLowest(rng: () => number = Math.random): { dice: number[]; dropped: number; total: number } {
  const dice = [
    rollSingleDie(6, rng),
    rollSingleDie(6, rng),
    rollSingleDie(6, rng),
    rollSingleDie(6, rng),
  ].sort((a, b) => a - b);
  return { dice, dropped: dice[0], total: dice[1] + dice[2] + dice[3] };
}

export function rollSixAbilityScores(rng: () => number = Math.random): number[] {
  return Array.from({ length: 6 }, () => roll4d6DropLowest(rng).total).sort((a, b) => b - a);
}

/**
 * Apply SRD 5.2 Background ability increases (+2/+1 or +1/+1/+1, cap 20).
 */
export function applyBackgroundAbilityBonuses(
  base: Record<SrdAbility, number>,
  eligible: [SrdAbility, SrdAbility, SrdAbility],
  bonuses: Partial<Record<SrdAbility, number>>,
): { scores: Record<SrdAbility, number>; valid: boolean; reason?: string } {
  const entries = (Object.entries(bonuses) as Array<[SrdAbility, number]>).filter(([, v]) => v > 0);
  const sum = entries.reduce((a, [, v]) => a + v, 0);
  if (sum !== 3) {
    return { scores: { ...base }, valid: false, reason: 'O antecedente deve somar exatamente +3 pontos (+2/+1 ou +1/+1/+1).' };
  }
  const values = entries.map(([, v]) => v).sort((a, b) => b - a);
  const isTwoOne = values.length === 2 && values[0] === 2 && values[1] === 1;
  const isOneOneOne = values.length === 3 && values.every((v) => v === 1);
  if (!isTwoOne && !isOneOneOne) {
    return { scores: { ...base }, valid: false, reason: 'Distribuição inválida: use +2/+1 ou +1/+1/+1.' };
  }
  for (const [ab] of entries) {
    if (!eligible.includes(ab)) {
      return { scores: { ...base }, valid: false, reason: `O atributo ${ab} não é permitido por este antecedente.` };
    }
  }
  const next = { ...base };
  for (const [ab, v] of entries) {
    next[ab] = Math.min(20, next[ab] + v);
  }
  return { scores: next, valid: true };
}

/** Official SRD 5.2 Level 1 Max HP = Class Hit Die max + CON mod + species bonus (e.g. Dwarf +1/lv). */
export function computeLevel1Hp(
  classId: SrdClassId,
  conScore: number,
  speciesId: string,
): number {
  const species = getSpeciesById(speciesId);
  const dieMax = CLASS_HIT_DIE[classId];
  return Math.max(1, dieMax + abilityMod(conScore) + (species?.hpPerLevelBonus ?? 0));
}

/** Official SRD 5.2 HP gain on level up (fixed or rolled, min 1 + species bonus). */
export function computeLevelUpHpGain(
  classId: SrdClassId,
  conScore: number,
  speciesId: string,
  rolledDieValue?: number,
): number {
  const species = getSpeciesById(speciesId);
  const die = CLASS_HIT_DIE[classId];
  const base = rolledDieValue !== undefined ? rolledDieValue : FIXED_HP_BY_DIE[die];
  return Math.max(1, base + abilityMod(conScore)) + (species?.hpPerLevelBonus ?? 0);
}

/**
 * SRD 5.2 p. 23: When CON modifier increases by delta at total level L,
 * Hit Point maximum increases retroactively by delta * L.
 */
export function applyRetroactiveConHp(
  currentMaxHp: number,
  totalLevel: number,
  oldConScore: number,
  newConScore: number,
): { newMaxHp: number; deltaHp: number } {
  const modDiff = abilityMod(newConScore) - abilityMod(oldConScore);
  const deltaHp = modDiff * Math.max(1, totalLevel);
  return {
    newMaxHp: Math.max(1, currentMaxHp + deltaHp),
    deltaHp,
  };
}
