import { describe, expect, it } from 'vitest';
import {
  SRD_15_CONDITIONS,
  SRD_GLOSSARY_ENTRIES,
  SRD_POISONS,
  SRD_TRAPS,
  computeEncounterXpBudget,
} from '../data/srd52/glossaryAndToolbox';
import {
  applyExhaustionDelta,
  evaluateConditionModifiers,
  getExhaustionEffects,
  isBloodied,
  resolveUnarmedStrikeDc,
  rollFallingDamage,
} from '../engine/srd52/conditions';
import { createEmptyEffectContext } from '../engine/srd52/effectBus';

describe('SRD 5.2 Glossary, 15 Conditions & Toolbox', () => {
  it('loads all 15 conditions, glossary entries, poisons, traps & XP budget', () => {
    expect(SRD_15_CONDITIONS).toHaveLength(15);
    expect(SRD_GLOSSARY_ENTRIES.length).toBeGreaterThanOrEqual(40);
    expect(SRD_POISONS.length).toBeGreaterThanOrEqual(7);
    expect(SRD_TRAPS.length).toBeGreaterThanOrEqual(6);
    expect(computeEncounterXpBudget(1, 4, 'low')).toBe(200);
    expect(computeEncounterXpBudget(3, 5, 'moderate')).toBe(1125);
    expect(computeEncounterXpBudget(15, 6, 'high')).toBe(46800);
  });

  it('enforces 2024 Exhaustion, Paralyzed/Unconscious, Bloodied, Falling & Unarmed Strike', () => {
    expect(getExhaustionEffects(3)).toEqual({ d20Penalty: -6, speedPenaltyFt: 15, isDead: false });
    expect(getExhaustionEffects(6).isDead).toBe(true);

    const ctx = createEmptyEffectContext({ exhaustionLevel: 5 });
    expect(applyExhaustionDelta(ctx, 1).diedFromExhaustion).toBe(true);

    const pMod = evaluateConditionModifiers(['paralyzed']);
    expect(pMod.autoCritWithin5ft).toBe(true);
    expect(pMod.autoFailStrDexSaves).toBe(true);
    expect(pMod.incapacitated).toBe(true);
    expect(pMod.speedZero).toBe(true);

    expect(isBloodied(10, 20)).toBe(true);
    expect(isBloodied(11, 20)).toBe(false);
    expect(rollFallingDamage(300, () => 0.5).diceCount).toBe(20); // max 20d6
    expect(resolveUnarmedStrikeDc(3, 2)).toBe(13);
  });
});
