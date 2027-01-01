/**
 * Official D&D 5.5 (SRD 5.2) core math utilities (pp. 5-8, 23).
 */

import type { SrdProficiencyMode } from '../../data/srd52/types';

/** SRD 5.2 global Rule: Always round down unless a specific rule explicitly says round up. */
export function roundDown(value: number): number {
  return Math.floor(value);
}

/** Clamp an ability score to official SRD 5.2 bounds (1..30). */
export function clampAbilityScore(score: number): number {
  if (!Number.isFinite(score)) return 10;
  return Math.min(30, Math.max(1, Math.trunc(score)));
}

/** Official Ability Modifier table (scores 1–30): floor((score - 10) / 2). */
export function abilityMod(score: number): number {
  return Math.floor((clampAbilityScore(score) - 10) / 2);
}

/** Official Proficiency Bonus table by Character Level or Monster CR (1–30). */
export function proficiencyBonus(levelOrCr: number): number {
  if (!Number.isFinite(levelOrCr) || levelOrCr <= 4) return 2;
  if (levelOrCr <= 8) return 3;
  if (levelOrCr <= 12) return 4;
  if (levelOrCr <= 16) return 5;
  if (levelOrCr <= 20) return 6;
  if (levelOrCr <= 24) return 7;
  if (levelOrCr <= 28) return 8;
  return 9;
}

/**
 * Parse SRD CR string (e.g., "0", "1/8", "1/4", "1/2", "1".."30") into numeric CR.
 */
export function parseCrValue(cr: string | number): number {
  if (typeof cr === 'number') return cr;
  const s = cr.trim();
  if (s === '1/8') return 0.125;
  if (s === '1/4') return 0.25;
  if (s === '1/2') return 0.5;
  const n = Number(s);
  return Number.isFinite(n) ? n : 0;
}

/**
 * SRD 5.2 Proficiency Bonus Rule (p. 8):
 * Never add PB more than once, and multiply/divide at most once.
 */
export function applyProficiency(pb: number, mode: SrdProficiencyMode): number {
  const base = Math.max(0, Math.trunc(pb));
  switch (mode) {
    case 'none':
      return 0;
    case 'half':
      return Math.floor(base / 2);
    case 'proficient':
      return base;
    case 'expertise':
      return base * 2;
  }
}

/** Official passive score calculation: 10 + modifier (+5 for advantage, -5 for disadvantage). */
export function passiveScore(
  abilityScore: number,
  pb: number,
  profMode: SrdProficiencyMode = 'none',
  advState: 'normal' | 'advantage' | 'disadvantage' = 'normal',
): number {
  const base = 10 + abilityMod(abilityScore) + applyProficiency(pb, profMode);
  if (advState === 'advantage') return base + 5;
  if (advState === 'disadvantage') return base - 5;
  return base;
}

/** Roll a die formula like "2d6+3" or "1d8" deterministically when rng is supplied. */
export function rollDiceFormula(
  formula: string,
  rng: () => number = Math.random,
  doubleDice = false,
): { total: number; dice: number[]; modifier: number; rawFormula: string } {
  const cleaned = formula.replace(/\s+/g, '');
  const m = cleaned.match(/^(\d+)d(\d+)([+-]\d+)?$/i);
  if (!m) {
    const flat = Number(cleaned);
    return { total: Number.isFinite(flat) ? flat : 0, dice: [], modifier: Number.isFinite(flat) ? flat : 0, rawFormula: formula };
  }
  const baseCount = Number(m[1]);
  const sides = Number(m[2]);
  const modifier = m[3] ? Number(m[3]) : 0;
  const count = doubleDice ? baseCount * 2 : baseCount;
  const dice: number[] = [];
  for (let i = 0; i < count; i++) {
    const val = Math.floor(rng() * sides) + 1;
    dice.push(Math.min(sides, Math.max(1, val)));
  }
  const sum = dice.reduce((a, b) => a + b, 0);
  return { total: sum + modifier, dice, modifier, rawFormula: formula };
}

/** Helper to roll a single die with optional injected rng (1..sides). */
export function rollSingleDie(sides: number, rng: () => number = Math.random): number {
  return Math.min(sides, Math.max(1, Math.floor(rng() * sides) + 1));
}
