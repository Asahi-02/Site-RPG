import { describe, expect, it } from 'vitest';
import {
  SRD_ARMORS,
  SRD_SPELLCASTING_SERVICES,
  SRD_TOOLS,
  SRD_WEAPONS,
  computeArmorAc,
  convertCoins,
  getArmorById,
  getWeaponById,
} from '../data/srd52/equipment';
import { canBrewPotionOfHealing, computeNonmagicalCraft, getSpellScrollCraftCost } from '../engine/srd52/crafting';
import { resolveWeaponMastery } from '../engine/srd52/weaponMasteries';

describe('SRD 5.2 Equipment, Coins, Tools & Crafting', () => {
  it('loads all 38 weapons (incl. Musket & Pistol), 12 armors + Shield, and 25 tools', () => {
    expect(SRD_WEAPONS).toHaveLength(38);
    expect(getWeaponById('musket')?.damageDice).toBe('1d12');
    expect(getWeaponById('pistol')?.damageDice).toBe('1d10');
    expect(SRD_ARMORS).toHaveLength(13);
    expect(SRD_TOOLS.filter((t) => t.category === 'artisan')).toHaveLength(17);
    expect(SRD_TOOLS.filter((t) => t.category === 'other')).toHaveLength(8);
    expect(SRD_SPELLCASTING_SERVICES).toHaveLength(7);
    expect(convertCoins(1, 'PP', 'CP')).toBe(1000);
    expect(convertCoins(1, 'GP', 'SP')).toBe(10);
  });

  it('computes armor AC, STR penalty, stealth disadvantage, and blocks casting without training', () => {
    const plate = getArmorById('plate_armor')!;
    expect(
      computeArmorAc({ armor: plate, hasShield: true, dexMod: 4, hasArmorTraining: true, hasShieldTraining: true, strScore: 12 }),
    ).toEqual({
      ac: 20,
      speedPenaltyFt: 10,
      stealthDisadvantage: true,
      canCastSpells: true,
      strDexDisadvantage: false,
    });
    expect(
      computeArmorAc({ armor: plate, hasShield: false, dexMod: 0, hasArmorTraining: false, hasShieldTraining: false, strScore: 15 }).canCastSpells,
    ).toBe(false);
  });

  it('executes all 8 weapon masteries and exact crafting rules', () => {
    expect(resolveWeaponMastery({ mastery: 'graze', hit: false, attackAbilityMod: 4, proficiencyBonus: 3, damageType: 'Slashing' }).grazeDamage).toBe(4);
    expect(resolveWeaponMastery({ mastery: 'cleave', hit: true, attackAbilityMod: 3, proficiencyBonus: 2, damageType: 'Slashing' }).cleaveSecondaryTargetAllowed).toBe(true);
    expect(resolveWeaponMastery({ mastery: 'nick', hit: true, attackAbilityMod: 3, proficiencyBonus: 2, damageType: 'Piercing' }).extraAttackAllowed).toBe(true);
    expect(resolveWeaponMastery({ mastery: 'push', hit: true, attackAbilityMod: 3, proficiencyBonus: 2, damageType: 'Bludgeoning', targetSize: 'Medium' }).pushDistanceFt).toBe(10);
    expect(resolveWeaponMastery({ mastery: 'sap', hit: true, attackAbilityMod: 3, proficiencyBonus: 2, damageType: 'Slashing' }).imposesDisadvantageNextAttack).toBe(true);
    expect(resolveWeaponMastery({ mastery: 'slow', hit: true, attackAbilityMod: 3, proficiencyBonus: 2, damageType: 'Piercing' }).slowAmountFt).toBe(10);
    expect(resolveWeaponMastery({ mastery: 'topple', hit: true, attackAbilityMod: 3, proficiencyBonus: 2, damageType: 'Bludgeoning', toppleSaveSucceeded: false }).appliesCondition).toBe('prone');
    expect(resolveWeaponMastery({ mastery: 'vex', hit: true, attackAbilityMod: 3, proficiencyBonus: 2, damageType: 'Piercing' }).grantsAdvantageNextAttack).toBe(true);

    expect(computeNonmagicalCraft(1500)).toEqual({ rawMaterialGp: 750, daysRequired: 150 });
    expect(canBrewPotionOfHealing(true, 25).allowed).toBe(true);
    expect(getSpellScrollCraftCost(9)).toEqual({ days: 120, costGp: 50000 });
  });
});
