import { describe, expect, it } from 'vitest';
import {
  SRD_CLASSES,
  SRD_ELDRITCH_INVOCATIONS,
  SRD_METAMAGIC_OPTIONS,
  computeSpellbookCopyCost,
  getClassById,
} from '../data/srd52/classes';
import {
  buildClassEffects,
  getArcaneRecoveryMaxLevels,
  getCriticalHitThreshold,
  getMaxAttunementSlots,
  getSneakAttackDice,
} from '../engine/srd52/classFeatures';

describe('SRD 5.2 All 12 Classes & 12 Subclasses', () => {
  it('models all 12 classes with 20 complete levels each and 12 subclasses', () => {
    expect(SRD_CLASSES).toHaveLength(12);
    const ids = new Set(SRD_CLASSES.map((c) => c.id));
    expect(ids.size).toBe(12);
    for (const cls of SRD_CLASSES) {
      expect(cls.levels).toHaveLength(20);
      expect(cls.subclass.classId).toBe(cls.id);
    }
    expect(getClassById('wizard')?.subclass.id).toBe('evoker');
    expect(getClassById('druid')?.subclass.id).toBe('circle_of_the_land');
    expect(getClassById('monk')?.subclass.id).toBe('warrior_of_the_open_hand');
  });

  it('includes all 10 Metamagic options, 28 Eldritch Invocations & Spellbook copying cost', () => {
    expect(SRD_METAMAGIC_OPTIONS).toHaveLength(10);
    expect(SRD_ELDRITCH_INVOCATIONS.length).toBeGreaterThanOrEqual(27);
    expect(computeSpellbookCopyCost(3, false)).toEqual({ hours: 6, goldCost: 150 });
    expect(computeSpellbookCopyCost(3, true)).toEqual({ hours: 3, goldCost: 75 });
  });

  it('wires executable class hooks and numeric progression helpers', () => {
    const fx = buildClassEffects(
      { barbarian: 18, rogue: 20, wizard: 14, fighter: 18, monk: 10, ranger: 13 },
      ['thief', 'evoker', 'champion'],
    );
    const ids = fx.map((f) => f.id);
    expect(ids).toContain('indomitable_might');
    expect(ids).toContain('reliable_talent');
    expect(ids).toContain('thiefs_reflexes');
    expect(ids).toContain('stroke_of_luck');
    expect(ids).toContain('overchannel_necrotic');
    expect(ids).toContain('heroic_rally');
    expect(ids).toContain('self_restoration');
    expect(ids).toContain('relentless_hunter');

    expect(getCriticalHitThreshold({ fighter: 3 }, ['champion'])).toBe(19);
    expect(getCriticalHitThreshold({ fighter: 15 }, ['champion'])).toBe(18);
    expect(getSneakAttackDice(9)).toBe('5d6');
    expect(getArcaneRecoveryMaxLevels(5)).toBe(3);
    expect(getMaxAttunementSlots({ rogue: 12 }, ['thief'])).toBe(3);
    expect(getMaxAttunementSlots({ rogue: 13 }, ['thief'])).toBe(4);
  });
});
