import { describe, expect, it } from 'vitest';
import {
  DRACONIC_ANCESTORS,
  ELVEN_LINEAGES,
  FIENDISH_LEGACIES,
  GIANT_ANCESTRIES,
  SRD_ALIGNMENTS,
  SRD_BACKGROUNDS,
  SRD_FEATS,
  SRD_RARE_LANGUAGES,
  SRD_SPECIES,
  SRD_STANDARD_LANGUAGES,
  SRD_TRINKETS,
  SRD_XP_TABLE,
  bonusFeatsAboveLevel20,
  canMulticlassInto,
  computeHitDicePool,
  computeMaxAttacksFromAction,
  computeMulticlassSpellSlots,
  createCustomBackground,
  levelFromXp,
  selectBestBaseAcFormula,
  validateFeatPrerequisite,
} from '../data/srd52';
import {
  SRD_STANDARD_ARRAY_BY_CLASS,
  applyBackgroundAbilityBonuses,
  applyRetroactiveConHp,
  computeLevel1Hp,
  computePointBuySpent,
  roll4d6DropLowest,
} from '../engine/srd52/characterBuilder';

describe('SRD 5.2 Origins, Species, Backgrounds & Feats', () => {
  it('loads all 4 backgrounds, 9 species with full tables, languages, alignments & 100 trinkets', () => {
    expect(SRD_BACKGROUNDS).toHaveLength(4);
    expect(SRD_SPECIES).toHaveLength(9);
    expect(DRACONIC_ANCESTORS).toHaveLength(10);
    expect(ELVEN_LINEAGES).toHaveLength(3);
    expect(GIANT_ANCESTRIES).toHaveLength(6);
    expect(FIENDISH_LEGACIES).toHaveLength(3);
    expect(SRD_STANDARD_LANGUAGES).toHaveLength(10);
    expect(SRD_RARE_LANGUAGES).toHaveLength(9);
    expect(SRD_ALIGNMENTS).toHaveLength(9);
    expect(SRD_TRINKETS).toHaveLength(100);
    expect(SRD_FEATS.length).toBeGreaterThanOrEqual(17);

    const custom = createCustomBackground({
      namePt: 'Cartógrafo Errante',
      eligibleAbilities: ['DEX', 'INT', 'WIS'],
      originFeatId: 'skilled',
      skills: ['perception', 'survival'],
      tool: "Cartographer's Tools",
    });
    expect(custom.isCustom).toBe(true);
    expect(custom.startingGoldOptionB).toBe(50);
  });

  it('validates feat prerequisites including Epic Boons (lv 19+) and Fighting Style', () => {
    const boon = SRD_FEATS.find((f) => f.id === 'boon_of_spell_recall')!;
    expect(
      validateFeatPrerequisite(boon, {
        level: 10,
        abilities: { STR: 10, DEX: 10, CON: 10, INT: 18, WIS: 10, CHA: 10 },
        hasFightingStyle: false,
        hasSpellcasting: true,
        ownedFeatIds: [],
      }).allowed,
    ).toBe(false);
    expect(
      validateFeatPrerequisite(boon, {
        level: 19,
        abilities: { STR: 10, DEX: 10, CON: 10, INT: 18, WIS: 10, CHA: 10 },
        hasFightingStyle: false,
        hasSpellcasting: true,
        ownedFeatIds: [],
      }).allowed,
    ).toBe(true);
  });

  it('validates Standard Arrays, Point Buy 27, Background +2/+1, 4d6 drop lowest and retroactive CON HP', () => {
    for (const arr of Object.values(SRD_STANDARD_ARRAY_BY_CLASS)) {
      expect(computePointBuySpent(arr)).toEqual({ spent: 27, remaining: 0, valid: true });
    }
    const bgRes = applyBackgroundAbilityBonuses(
      SRD_STANDARD_ARRAY_BY_CLASS.fighter,
      ['STR', 'DEX', 'CON'],
      { STR: 2, CON: 1 },
    );
    expect(bgRes.valid).toBe(true);
    expect(bgRes.scores.STR).toBe(17);
    expect(bgRes.scores.CON).toBe(14);

    const rolled = roll4d6DropLowest(() => 0.5); // all 4s -> 12
    expect(rolled.total).toBe(12);

    // Dwarf Barbarian with CON 16 (+3): 12 + 3 + 1 = 16 HP at lv 1
    expect(computeLevel1Hp('barbarian', 16, 'dwarf')).toBe(16);
    // Retroactive CON 17 -> 18 (+1 mod) at level 8 adds +8 HP
    expect(applyRetroactiveConHp(60, 8, 17, 18)).toEqual({ newMaxHp: 68, deltaHp: 8 });
  });
});

describe('SRD 5.2 XP Progression & Multiclassing', () => {
  it('computes official XP 1-20 and bonus feats above 355,000 XP', () => {
    expect(SRD_XP_TABLE).toHaveLength(20);
    expect(levelFromXp(0)).toBe(1);
    expect(levelFromXp(6500)).toBe(5);
    expect(levelFromXp(355000)).toBe(20);
    expect(bonusFeatsAboveLevel20(415000)).toBe(2);
  });

  it('enforces Multiclass prereqs, Hit Dice pools, Extra Attack cap, AC choice & Spellcaster table', () => {
    expect(
      canMulticlassInto({ fighter: 3 }, 'wizard', { STR: 15, DEX: 10, CON: 14, INT: 12, WIS: 10, CHA: 8 }).allowed,
    ).toBe(false);
    expect(
      canMulticlassInto({ fighter: 3 }, 'wizard', { STR: 15, DEX: 10, CON: 14, INT: 14, WIS: 10, CHA: 8 }).allowed,
    ).toBe(true);

    // Ranger 4 / Sorcerer 3 -> effective caster level 3 + ceil(4/2) = 5 -> [4,3,2]
    const slots = computeMulticlassSpellSlots({ ranger: 4, sorcerer: 3, warlock: 3 });
    expect(slots.effectiveCasterLevel).toBe(5);
    expect(slots.spellSlots.slice(0, 3)).toEqual([4, 3, 2]);
    expect(slots.pactMagic).toEqual({ slots: 2, slotLevel: 2 });

    expect(computeHitDicePool({ cleric: 5, paladin: 5 })).toEqual({ 6: 0, 8: 5, 10: 5, 12: 0 });
    expect(computeMaxAttacksFromAction({ barbarian: 5, paladin: 5 })).toBe(2); // no stack
    expect(computeMaxAttacksFromAction({ fighter: 11, barbarian: 5 })).toBe(3);
    expect(selectBestBaseAcFormula([{ label: 'Monk', ac: 15 }, { label: 'Draconic', ac: 16 }]).label).toBe('Draconic');
  });
});
