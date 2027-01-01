/**
 * Official SRD 5.2 Crafting Rules (p. 103):
 * - Crafting Nonmagical Items (50% raw material cost, 1 day per 10 GP rounded up)
 * - Brewing Potions of Healing (Herbalism Kit, 25 GP, 1 day)
 * - Scribing Spell Scrolls (Levels 0-9 exact table)
 */

export const SPELL_SCROLL_COSTS: Record<number, { days: number; costGp: number }> = {
  0: { days: 1, costGp: 15 },
  1: { days: 1, costGp: 25 },
  2: { days: 3, costGp: 100 },
  3: { days: 5, costGp: 150 },
  4: { days: 10, costGp: 1000 },
  5: { days: 25, costGp: 1500 },
  6: { days: 40, costGp: 10000 },
  7: { days: 50, costGp: 12500 },
  8: { days: 60, costGp: 15000 },
  9: { days: 120, costGp: 50000 },
};

export function computeNonmagicalCraft(purchaseCostGp: number, assistants = 0): {
  rawMaterialGp: number;
  daysRequired: number;
} {
  const rawMaterialGp = Math.floor(Math.max(0, purchaseCostGp) / 2);
  const baseDays = Math.max(1, Math.ceil(Math.max(0.01, purchaseCostGp) / 10));
  const workers = 1 + Math.max(0, Math.trunc(assistants));
  const daysRequired = Math.max(1, Math.ceil(baseDays / workers));
  return { rawMaterialGp, daysRequired };
}

export function canBrewPotionOfHealing(hasHerbalismKitProficiency: boolean, goldAvailable: number): {
  allowed: boolean;
  rawMaterialGp: number;
  daysRequired: number;
  reason?: string;
} {
  if (!hasHerbalismKitProficiency) {
    return { allowed: false, rawMaterialGp: 25, daysRequired: 1, reason: 'Requer proficiência com Kit de Herbalismo.' };
  }
  if (goldAvailable < 25) {
    return { allowed: false, rawMaterialGp: 25, daysRequired: 1, reason: 'Requer 25 PO de matérias-primas.' };
  }
  return { allowed: true, rawMaterialGp: 25, daysRequired: 1 };
}

export function getSpellScrollCraftCost(spellLevel: number): { days: number; costGp: number } {
  const clamped = Math.min(9, Math.max(0, Math.trunc(spellLevel)));
  return SPELL_SCROLL_COSTS[clamped];
}
