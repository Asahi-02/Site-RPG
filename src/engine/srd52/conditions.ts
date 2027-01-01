/**
 * Executable SRD 5.2 Conditions (incl. 2024 Exhaustion), Bloodied,
 * Unarmed Strike & Hazards (pp. 176-191).
 */

import type { SrdConditionId, SrdEffectContext } from '../../data/srd52/types';
import { rollDiceFormula } from './math';

export function isBloodied(hp: number, maxHp: number): boolean {
  return hp > 0 && hp <= Math.floor(maxHp / 2);
}

/** 2024 Exhaustion rule (SRD 5.2 p. 180). */
export function getExhaustionEffects(level: number): {
  d20Penalty: number;
  speedPenaltyFt: number;
  isDead: boolean;
} {
  const lv = Math.min(6, Math.max(0, Math.trunc(level)));
  return {
    d20Penalty: -2 * lv,
    speedPenaltyFt: 5 * lv,
    isDead: lv >= 6,
  };
}

export function applyExhaustionDelta(ctx: SrdEffectContext, delta: number): {
  newLevel: number;
  diedFromExhaustion: boolean;
} {
  const next = Math.min(6, Math.max(0, ctx.exhaustionLevel + Math.trunc(delta)));
  ctx.exhaustionLevel = next;
  return { newLevel: next, diedFromExhaustion: next >= 6 };
}

/** Compute effective condition penalties on a creature's D20 tests & actions. */
export function evaluateConditionModifiers(conditions: readonly SrdConditionId[]): {
  disadvantageOnAttacks: boolean;
  disadvantageOnChecks: boolean;
  autoFailStrDexSaves: boolean;
  grantsAdvantageToAttackers: boolean;
  autoCritWithin5ft: boolean;
  incapacitated: boolean;
  speedZero: boolean;
  advantageOnInitiative: boolean;
  disadvantageOnInitiative: boolean;
} {
  const has = (c: SrdConditionId) => conditions.includes(c);
  const paralyzed = has('paralyzed');
  const unconscious = has('unconscious');
  const stunned = has('stunned');
  const petrified = has('petrified');
  const inc = has('incapacitated') || paralyzed || unconscious || stunned || petrified;
  return {
    disadvantageOnAttacks: has('blinded') || has('frightened') || has('poisoned') || has('prone') || has('restrained'),
    disadvantageOnChecks: has('frightened') || has('poisoned'),
    autoFailStrDexSaves: paralyzed || stunned || unconscious || petrified,
    grantsAdvantageToAttackers: has('blinded') || paralyzed || petrified || has('restrained') || stunned || unconscious,
    autoCritWithin5ft: paralyzed || unconscious,
    incapacitated: inc,
    speedZero: has('grappled') || paralyzed || petrified || has('restrained') || stunned || unconscious,
    advantageOnInitiative: has('invisible'),
    disadvantageOnInitiative: inc,
  };
}

/** SRD 5.2 Falling Damage: 1d6 Bludgeoning per 10 ft, max 20d6 (p. 181). */
export function rollFallingDamage(distanceFt: number, rng: () => number = Math.random): {
  diceCount: number;
  damage: number;
  landsProne: boolean;
} {
  const diceCount = Math.min(20, Math.floor(Math.max(0, distanceFt) / 10));
  if (diceCount === 0) return { diceCount: 0, damage: 0, landsProne: false };
  const rolled = rollDiceFormula(`${diceCount}d6`, rng);
  return { diceCount, damage: rolled.total, landsProne: true };
}

/** SRD 5.2 Unarmed Strike options (p. 191): Damage, Grapple, Shove. */
export function resolveUnarmedStrikeDc(strMod: number, proficiencyBonus: number): number {
  return 8 + strMod + proficiencyBonus;
}
