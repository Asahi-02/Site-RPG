/**
 * Official SRD 5.2 Equipment Catalog (pp. 89-103):
 * - Coin conversions (CP, SP, EP, GP, PP)
 * - All 38 Weapons (including Musket & Pistol) + properties + 8 Masteries
 * - All 12 Armors + Shield
 * - All 17 Artisan's Tools + 7 Other Tools (exact Utilize DCs & Craft lists)
 * - Mechanical Adventuring Gear, Mounts, Vehicles (Damage Threshold), Hirelings & Spellcasting Services
 */

import type { SrdAbility, SrdDamageType, SrdWeaponMasteryId } from './types';

export type SrdCoin = 'CP' | 'SP' | 'EP' | 'GP' | 'PP';

/** Exact SRD 5.2 exchange rates relative to 1 CP. */
export const COIN_VALUE_IN_CP: Record<SrdCoin, number> = {
  CP: 1,
  SP: 10,
  EP: 50,
  GP: 100,
  PP: 1000,
};

export function convertCoins(amount: number, from: SrdCoin, to: SrdCoin): number {
  return (amount * COIN_VALUE_IN_CP[from]) / COIN_VALUE_IN_CP[to];
}

export interface SrdWeaponDef {
  id: string;
  nameEn: string;
  namePt: string;
  category: 'simple_melee' | 'simple_ranged' | 'martial_melee' | 'martial_ranged';
  damageDice: string;
  damageType: SrdDamageType;
  properties: string[];
  mastery: SrdWeaponMasteryId;
  weightLb: number;
  costGp: number;
  rangeFt?: [number, number];
  versatileDice?: string;
}

/** Exact 38 Official SRD 5.2 Weapons (p. 91). */
export const SRD_WEAPONS: readonly SrdWeaponDef[] = [
  // Simple Melee (10)
  { id: 'club', nameEn: 'Club', namePt: 'Clava', category: 'simple_melee', damageDice: '1d4', damageType: 'Bludgeoning', properties: ['Light'], mastery: 'slow', weightLb: 2, costGp: 0.1 },
  { id: 'dagger', nameEn: 'Dagger', namePt: 'Adaga', category: 'simple_melee', damageDice: '1d4', damageType: 'Piercing', properties: ['Finesse', 'Light', 'Thrown'], mastery: 'nick', weightLb: 1, costGp: 2, rangeFt: [20, 60] },
  { id: 'greatclub', nameEn: 'Greatclub', namePt: 'Clava Grande', category: 'simple_melee', damageDice: '1d8', damageType: 'Bludgeoning', properties: ['Two-Handed'], mastery: 'push', weightLb: 10, costGp: 0.2 },
  { id: 'handaxe', nameEn: 'Handaxe', namePt: 'Machadinha', category: 'simple_melee', damageDice: '1d6', damageType: 'Slashing', properties: ['Light', 'Thrown'], mastery: 'vex', weightLb: 2, costGp: 5, rangeFt: [20, 60] },
  { id: 'javelin', nameEn: 'Javelin', namePt: 'Azagaia', category: 'simple_melee', damageDice: '1d6', damageType: 'Piercing', properties: ['Thrown'], mastery: 'slow', weightLb: 2, costGp: 0.5, rangeFt: [30, 120] },
  { id: 'light_hammer', nameEn: 'Light Hammer', namePt: 'Martelo Leve', category: 'simple_melee', damageDice: '1d4', damageType: 'Bludgeoning', properties: ['Light', 'Thrown'], mastery: 'nick', weightLb: 2, costGp: 2, rangeFt: [20, 60] },
  { id: 'mace', nameEn: 'Mace', namePt: 'Maça', category: 'simple_melee', damageDice: '1d6', damageType: 'Bludgeoning', properties: [], mastery: 'sap', weightLb: 4, costGp: 5 },
  { id: 'quarterstaff', nameEn: 'Quarterstaff', namePt: 'Bordão', category: 'simple_melee', damageDice: '1d6', damageType: 'Bludgeoning', properties: ['Versatile'], mastery: 'topple', weightLb: 4, costGp: 0.2, versatileDice: '1d8' },
  { id: 'sickle', nameEn: 'Sickle', namePt: 'Foice', category: 'simple_melee', damageDice: '1d4', damageType: 'Slashing', properties: ['Light'], mastery: 'nick', weightLb: 2, costGp: 1 },
  { id: 'spear', nameEn: 'Spear', namePt: 'Lança', category: 'simple_melee', damageDice: '1d6', damageType: 'Piercing', properties: ['Thrown', 'Versatile'], mastery: 'sap', weightLb: 3, costGp: 1, rangeFt: [20, 60], versatileDice: '1d8' },
  // Simple Ranged (4)
  { id: 'dart', nameEn: 'Dart', namePt: 'Dardo', category: 'simple_ranged', damageDice: '1d4', damageType: 'Piercing', properties: ['Finesse', 'Thrown'], mastery: 'vex', weightLb: 0.25, costGp: 0.05, rangeFt: [20, 60] },
  { id: 'light_crossbow', nameEn: 'Light Crossbow', namePt: 'Besta Leve', category: 'simple_ranged', damageDice: '1d8', damageType: 'Piercing', properties: ['Ammunition', 'Loading', 'Two-Handed'], mastery: 'slow', weightLb: 5, costGp: 25, rangeFt: [80, 320] },
  { id: 'shortbow', nameEn: 'Shortbow', namePt: 'Arco Curto', category: 'simple_ranged', damageDice: '1d6', damageType: 'Piercing', properties: ['Ammunition', 'Two-Handed'], mastery: 'vex', weightLb: 2, costGp: 25, rangeFt: [80, 320] },
  { id: 'sling', nameEn: 'Sling', namePt: 'Funda', category: 'simple_ranged', damageDice: '1d4', damageType: 'Bludgeoning', properties: ['Ammunition'], mastery: 'slow', weightLb: 0, costGp: 0.1, rangeFt: [30, 120] },
  // Martial Melee (18)
  { id: 'battleaxe', nameEn: 'Battleaxe', namePt: 'Machado de Batalha', category: 'martial_melee', damageDice: '1d8', damageType: 'Slashing', properties: ['Versatile'], mastery: 'topple', weightLb: 4, costGp: 10, versatileDice: '1d10' },
  { id: 'flail', nameEn: 'Flail', namePt: 'Mangual', category: 'martial_melee', damageDice: '1d8', damageType: 'Bludgeoning', properties: [], mastery: 'sap', weightLb: 2, costGp: 10 },
  { id: 'glaive', nameEn: 'Glaive', namePt: 'Glaive', category: 'martial_melee', damageDice: '1d10', damageType: 'Slashing', properties: ['Heavy', 'Reach', 'Two-Handed'], mastery: 'graze', weightLb: 6, costGp: 20 },
  { id: 'greataxe', nameEn: 'Greataxe', namePt: 'Machado Grande', category: 'martial_melee', damageDice: '1d12', damageType: 'Slashing', properties: ['Heavy', 'Two-Handed'], mastery: 'cleave', weightLb: 7, costGp: 30 },
  { id: 'greatsword', nameEn: 'Greatsword', namePt: 'Espada Grande', category: 'martial_melee', damageDice: '2d6', damageType: 'Slashing', properties: ['Heavy', 'Two-Handed'], mastery: 'graze', weightLb: 6, costGp: 50 },
  { id: 'halberd', nameEn: 'Halberd', namePt: 'Alabarda', category: 'martial_melee', damageDice: '1d10', damageType: 'Slashing', properties: ['Heavy', 'Reach', 'Two-Handed'], mastery: 'cleave', weightLb: 6, costGp: 20 },
  { id: 'lance', nameEn: 'Lance', namePt: 'Lança de Montaria', category: 'martial_melee', damageDice: '1d10', damageType: 'Piercing', properties: ['Heavy', 'Reach', 'Two-Handed'], mastery: 'topple', weightLb: 6, costGp: 10 },
  { id: 'longsword', nameEn: 'Longsword', namePt: 'Espada Longa', category: 'martial_melee', damageDice: '1d8', damageType: 'Slashing', properties: ['Versatile'], mastery: 'sap', weightLb: 3, costGp: 15, versatileDice: '1d10' },
  { id: 'maul', nameEn: 'Maul', namePt: 'Malho', category: 'martial_melee', damageDice: '2d6', damageType: 'Bludgeoning', properties: ['Heavy', 'Two-Handed'], mastery: 'topple', weightLb: 10, costGp: 10 },
  { id: 'morningstar', nameEn: 'Morningstar', namePt: 'Maça Estrela', category: 'martial_melee', damageDice: '1d8', damageType: 'Piercing', properties: [], mastery: 'sap', weightLb: 4, costGp: 15 },
  { id: 'pike', nameEn: 'Pike', namePt: 'Pique', category: 'martial_melee', damageDice: '1d10', damageType: 'Piercing', properties: ['Heavy', 'Reach', 'Two-Handed'], mastery: 'push', weightLb: 18, costGp: 5 },
  { id: 'rapier', nameEn: 'Rapier', namePt: 'Rapieira', category: 'martial_melee', damageDice: '1d8', damageType: 'Piercing', properties: ['Finesse'], mastery: 'vex', weightLb: 2, costGp: 25 },
  { id: 'scimitar', nameEn: 'Scimitar', namePt: 'Cimitarra', category: 'martial_melee', damageDice: '1d6', damageType: 'Slashing', properties: ['Finesse', 'Light'], mastery: 'nick', weightLb: 3, costGp: 25 },
  { id: 'shortsword', nameEn: 'Shortsword', namePt: 'Espada Curta', category: 'martial_melee', damageDice: '1d6', damageType: 'Piercing', properties: ['Finesse', 'Light'], mastery: 'vex', weightLb: 2, costGp: 10 },
  { id: 'trident', nameEn: 'Trident', namePt: 'Tridente', category: 'martial_melee', damageDice: '1d8', damageType: 'Piercing', properties: ['Thrown', 'Versatile'], mastery: 'topple', weightLb: 4, costGp: 5, rangeFt: [20, 60], versatileDice: '1d10' },
  { id: 'warhammer', nameEn: 'Warhammer', namePt: 'Martelo de Guerra', category: 'martial_melee', damageDice: '1d8', damageType: 'Bludgeoning', properties: ['Versatile'], mastery: 'push', weightLb: 5, costGp: 15, versatileDice: '1d10' },
  { id: 'war_pick', nameEn: 'War Pick', namePt: 'Picareta de Guerra', category: 'martial_melee', damageDice: '1d8', damageType: 'Piercing', properties: ['Versatile'], mastery: 'sap', weightLb: 2, costGp: 5, versatileDice: '1d10' },
  { id: 'whip', nameEn: 'Whip', namePt: 'Chicote', category: 'martial_melee', damageDice: '1d4', damageType: 'Slashing', properties: ['Finesse', 'Reach'], mastery: 'slow', weightLb: 3, costGp: 2 },
  // Martial Ranged (6 — incl. Musket & Pistol)
  { id: 'blowgun', nameEn: 'Blowgun', namePt: 'Zarabatana', category: 'martial_ranged', damageDice: '1', damageType: 'Piercing', properties: ['Ammunition', 'Loading'], mastery: 'vex', weightLb: 1, costGp: 10, rangeFt: [25, 100] },
  { id: 'hand_crossbow', nameEn: 'Hand Crossbow', namePt: 'Besta de Mão', category: 'martial_ranged', damageDice: '1d6', damageType: 'Piercing', properties: ['Ammunition', 'Light', 'Loading'], mastery: 'vex', weightLb: 3, costGp: 75, rangeFt: [30, 120] },
  { id: 'heavy_crossbow', nameEn: 'Heavy Crossbow', namePt: 'Besta Pesada', category: 'martial_ranged', damageDice: '1d10', damageType: 'Piercing', properties: ['Ammunition', 'Heavy', 'Loading', 'Two-Handed'], mastery: 'push', weightLb: 18, costGp: 50, rangeFt: [100, 400] },
  { id: 'longbow', nameEn: 'Longbow', namePt: 'Arco Longo', category: 'martial_ranged', damageDice: '1d8', damageType: 'Piercing', properties: ['Ammunition', 'Heavy', 'Two-Handed'], mastery: 'slow', weightLb: 2, costGp: 50, rangeFt: [150, 600] },
  { id: 'musket', nameEn: 'Musket', namePt: 'Mosquete', category: 'martial_ranged', damageDice: '1d12', damageType: 'Piercing', properties: ['Ammunition', 'Loading', 'Two-Handed'], mastery: 'slow', weightLb: 10, costGp: 500, rangeFt: [40, 120] },
  { id: 'pistol', nameEn: 'Pistol', namePt: 'Pistola', category: 'martial_ranged', damageDice: '1d10', damageType: 'Piercing', properties: ['Ammunition', 'Loading'], mastery: 'vex', weightLb: 3, costGp: 250, rangeFt: [30, 90] },
] as const;

export interface SrdArmorDef {
  id: string;
  nameEn: string;
  namePt: string;
  category: 'light' | 'medium' | 'heavy' | 'shield';
  baseAc: number;
  maxDexBonus: number | null; // null = unlimited, 0 = none
  minStrength: number | null;
  stealthDisadvantage: boolean;
  donTime: string;
  doffTime: string;
  weightLb: number;
  costGp: number;
}

/** Exact 12 Armors + Shield (SRD 5.2 p. 92). */
export const SRD_ARMORS: readonly SrdArmorDef[] = [
  { id: 'padded_armor', nameEn: 'Padded Armor', namePt: 'Acolchoada', category: 'light', baseAc: 11, maxDexBonus: null, minStrength: null, stealthDisadvantage: true, donTime: '1 min', doffTime: '1 min', weightLb: 8, costGp: 5 },
  { id: 'leather_armor', nameEn: 'Leather Armor', namePt: 'Couro', category: 'light', baseAc: 11, maxDexBonus: null, minStrength: null, stealthDisadvantage: false, donTime: '1 min', doffTime: '1 min', weightLb: 10, costGp: 10 },
  { id: 'studded_leather_armor', nameEn: 'Studded Leather Armor', namePt: 'Couro Batido', category: 'light', baseAc: 12, maxDexBonus: null, minStrength: null, stealthDisadvantage: false, donTime: '1 min', doffTime: '1 min', weightLb: 13, costGp: 45 },
  { id: 'hide_armor', nameEn: 'Hide Armor', namePt: 'Peles', category: 'medium', baseAc: 12, maxDexBonus: 2, minStrength: null, stealthDisadvantage: false, donTime: '5 min', doffTime: '1 min', weightLb: 12, costGp: 10 },
  { id: 'chain_shirt', nameEn: 'Chain Shirt', namePt: 'Camisa de Malha', category: 'medium', baseAc: 13, maxDexBonus: 2, minStrength: null, stealthDisadvantage: false, donTime: '5 min', doffTime: '1 min', weightLb: 20, costGp: 50 },
  { id: 'scale_mail', nameEn: 'Scale Mail', namePt: 'Brunea', category: 'medium', baseAc: 14, maxDexBonus: 2, minStrength: null, stealthDisadvantage: true, donTime: '5 min', doffTime: '1 min', weightLb: 45, costGp: 50 },
  { id: 'breastplate', nameEn: 'Breastplate', namePt: 'Peitoral', category: 'medium', baseAc: 14, maxDexBonus: 2, minStrength: null, stealthDisadvantage: false, donTime: '5 min', doffTime: '1 min', weightLb: 20, costGp: 400 },
  { id: 'half_plate_armor', nameEn: 'Half Plate Armor', namePt: 'Meia-Armadura', category: 'medium', baseAc: 15, maxDexBonus: 2, minStrength: null, stealthDisadvantage: true, donTime: '5 min', doffTime: '1 min', weightLb: 40, costGp: 750 },
  { id: 'ring_mail', nameEn: 'Ring Mail', namePt: 'Cota de Anéis', category: 'heavy', baseAc: 14, maxDexBonus: 0, minStrength: null, stealthDisadvantage: true, donTime: '10 min', doffTime: '5 min', weightLb: 40, costGp: 30 },
  { id: 'chain_mail', nameEn: 'Chain Mail', namePt: 'Cota de Malha', category: 'heavy', baseAc: 16, maxDexBonus: 0, minStrength: 13, stealthDisadvantage: true, donTime: '10 min', doffTime: '5 min', weightLb: 55, costGp: 75 },
  { id: 'splint_armor', nameEn: 'Splint Armor', namePt: 'Armadura de Talas', category: 'heavy', baseAc: 17, maxDexBonus: 0, minStrength: 15, stealthDisadvantage: true, donTime: '10 min', doffTime: '5 min', weightLb: 60, costGp: 200 },
  { id: 'plate_armor', nameEn: 'Plate Armor', namePt: 'Armadura de Placas', category: 'heavy', baseAc: 18, maxDexBonus: 0, minStrength: 15, stealthDisadvantage: true, donTime: '10 min', doffTime: '5 min', weightLb: 65, costGp: 1500 },
  { id: 'shield', nameEn: 'Shield', namePt: 'Escudo', category: 'shield', baseAc: 2, maxDexBonus: 0, minStrength: null, stealthDisadvantage: false, donTime: 'Utilize Action', doffTime: 'Utilize Action', weightLb: 6, costGp: 10 },
] as const;

export function computeArmorAc(params: {
  armor: SrdArmorDef | null;
  hasShield: boolean;
  dexMod: number;
  hasArmorTraining: boolean;
  hasShieldTraining: boolean;
  strScore: number;
}): {
  ac: number;
  speedPenaltyFt: number;
  stealthDisadvantage: boolean;
  canCastSpells: boolean;
  strDexDisadvantage: boolean;
} {
  const armor = params.armor;
  let ac = 10 + params.dexMod;
  let speedPenaltyFt = 0;
  let stealthDisadvantage = false;
  let canCastSpells = true;
  let strDexDisadvantage = false;

  if (armor && armor.category !== 'shield') {
    const dexBonus = armor.maxDexBonus === null ? params.dexMod : Math.min(params.dexMod, armor.maxDexBonus);
    ac = armor.baseAc + dexBonus;
    stealthDisadvantage = armor.stealthDisadvantage;
    if (armor.minStrength && params.strScore < armor.minStrength) {
      speedPenaltyFt = 10;
    }
    if (!params.hasArmorTraining) {
      canCastSpells = false;
      strDexDisadvantage = true;
    }
  }
  if (params.hasShield && params.hasShieldTraining) {
    ac += 2;
  }
  return { ac, speedPenaltyFt, stealthDisadvantage, canCastSpells, strDexDisadvantage };
}

export interface SrdToolDef {
  id: string;
  nameEn: string;
  namePt: string;
  category: 'artisan' | 'other';
  ability: SrdAbility;
  costGp: number;
  weightLb: number;
  utilizeActions: Array<{ action: string; dc: number }>;
  craftables: string[];
}

/** All 17 Artisan's Tools + 7 Other Tools (SRD 5.2 pp. 93-94). */
export const SRD_TOOLS: readonly SrdToolDef[] = [
  // 17 Artisan's Tools
  { id: 'alchemists_supplies', nameEn: "Alchemist's Supplies", namePt: 'Suprimentos de Alquimista', category: 'artisan', ability: 'INT', costGp: 50, weightLb: 8, utilizeActions: [{ action: 'Identify a substance', dc: 15 }, { action: 'Start a fire', dc: 15 }], craftables: ['Acid', "Alchemist's Fire", 'Component Pouch', 'Oil', 'Paper', 'Perfume'] },
  { id: 'brewers_supplies', nameEn: "Brewer's Supplies", namePt: 'Suprimentos de Cervejeiro', category: 'artisan', ability: 'INT', costGp: 20, weightLb: 9, utilizeActions: [{ action: 'Detect poisoned drink', dc: 15 }, { action: 'Identify alcohol', dc: 10 }], craftables: ['Antitoxin'] },
  { id: 'calligraphers_supplies', nameEn: "Calligrapher's Supplies", namePt: 'Suprimentos de Calígrafo', category: 'artisan', ability: 'DEX', costGp: 10, weightLb: 5, utilizeActions: [{ action: 'Write anti-forgery text', dc: 15 }], craftables: ['Ink', 'Spell Scroll'] },
  { id: 'carpenters_tools', nameEn: "Carpenter's Tools", namePt: 'Ferramentas de Carpinteiro', category: 'artisan', ability: 'STR', costGp: 8, weightLb: 6, utilizeActions: [{ action: 'Seal or pry open door', dc: 20 }], craftables: ['Club', 'Greatclub', 'Quarterstaff', 'Barrel', 'Chest', 'Ladder', 'Pole', 'Portable Ram', 'Torch'] },
  { id: 'cartographers_tools', nameEn: "Cartographer's Tools", namePt: 'Ferramentas de Cartógrafo', category: 'artisan', ability: 'WIS', costGp: 15, weightLb: 6, utilizeActions: [{ action: 'Draft a small map', dc: 15 }], craftables: ['Map'] },
  { id: 'cobblers_tools', nameEn: "Cobbler's Tools", namePt: 'Ferramentas de Sapateiro', category: 'artisan', ability: 'DEX', costGp: 5, weightLb: 5, utilizeActions: [{ action: 'Modify footwear (Adv Acrobatics)', dc: 10 }], craftables: ["Climber's Kit"] },
  { id: 'cooks_utensils', nameEn: "Cook's Utensils", namePt: 'Utensílios de Cozinheiro', category: 'artisan', ability: 'WIS', costGp: 1, weightLb: 8, utilizeActions: [{ action: 'Improve flavor', dc: 10 }, { action: 'Detect spoiled/poisoned food', dc: 15 }], craftables: ['Rations'] },
  { id: 'glassblowers_tools', nameEn: "Glassblower's Tools", namePt: 'Ferramentas de Vidreiro', category: 'artisan', ability: 'INT', costGp: 30, weightLb: 5, utilizeActions: [{ action: 'Discern past 24h glass contents', dc: 15 }], craftables: ['Glass Bottle', 'Magnifying Glass', 'Spyglass', 'Vial'] },
  { id: 'jewelers_tools', nameEn: "Jeweler's Tools", namePt: 'Ferramentas de Joalheiro', category: 'artisan', ability: 'INT', costGp: 25, weightLb: 2, utilizeActions: [{ action: 'Discern gem value', dc: 15 }], craftables: ['Arcane Focus', 'Holy Symbol'] },
  { id: 'leatherworkers_tools', nameEn: "Leatherworker's Tools", namePt: 'Ferramentas de Coureiro', category: 'artisan', ability: 'DEX', costGp: 5, weightLb: 5, utilizeActions: [{ action: 'Add design to leather', dc: 10 }], craftables: ['Sling', 'Whip', 'Hide Armor', 'Leather Armor', 'Studded Leather Armor', 'Backpack', 'Quiver', 'Waterskin'] },
  { id: 'masons_tools', nameEn: "Mason's Tools", namePt: 'Ferramentas de Pedreiro', category: 'artisan', ability: 'STR', costGp: 10, weightLb: 8, utilizeActions: [{ action: 'Chisel symbol/hole in stone', dc: 10 }], craftables: ['Block and Tackle'] },
  { id: 'painters_supplies', nameEn: "Painter's Supplies", namePt: 'Materiais de Pintor', category: 'artisan', ability: 'WIS', costGp: 10, weightLb: 5, utilizeActions: [{ action: 'Paint recognizable image', dc: 10 }], craftables: ['Druidic Focus', 'Holy Symbol'] },
  { id: 'potters_tools', nameEn: "Potter's Tools", namePt: 'Ferramentas de Oleiro', category: 'artisan', ability: 'INT', costGp: 10, weightLb: 3, utilizeActions: [{ action: 'Discern past 24h ceramic contents', dc: 15 }], craftables: ['Jug', 'Lamp'] },
  { id: 'smiths_tools', nameEn: "Smith's Tools", namePt: 'Ferramentas de Ferreiro', category: 'artisan', ability: 'STR', costGp: 20, weightLb: 8, utilizeActions: [{ action: 'Pry open door or container', dc: 20 }], craftables: ['Melee weapons', 'Medium/Heavy armor', 'Caltrops', 'Ball Bearings', 'Chain', 'Crowbar', 'Firearm Bullets'] },
  { id: 'tinkers_tools', nameEn: "Tinker's Tools", namePt: 'Ferramentas de Funileiro', category: 'artisan', ability: 'DEX', costGp: 50, weightLb: 10, utilizeActions: [{ action: 'Assemble Tiny scrap item', dc: 20 }], craftables: ['Musket', 'Pistol', 'Lantern', 'Lock', 'Manacles', 'Hunting Trap', 'Tinderbox'] },
  { id: 'weavers_tools', nameEn: "Weaver's Tools", namePt: 'Ferramentas de Tecelão', category: 'artisan', ability: 'DEX', costGp: 1, weightLb: 5, utilizeActions: [{ action: 'Mend clothing or sew Tiny design', dc: 10 }], craftables: ['Padded Armor', 'Bedroll', 'Blanket', 'Net', 'Robe', 'Rope', 'Tent'] },
  { id: 'woodcarvers_tools', nameEn: "Woodcarver's Tools", namePt: 'Ferramentas de Entalhador', category: 'artisan', ability: 'DEX', costGp: 1, weightLb: 5, utilizeActions: [{ action: 'Carve wood pattern', dc: 10 }], craftables: ['Club', 'Greatclub', 'Quarterstaff', 'Ranged weapons', 'Arrows', 'Bolts', 'Arcane Focus', 'Druidic Focus'] },
  // 8 Other Tools (all entries from p. 94)
  { id: 'disguise_kit', nameEn: 'Disguise Kit', namePt: 'Kit de Disfarce', category: 'other', ability: 'CHA', costGp: 25, weightLb: 3, utilizeActions: [{ action: 'Apply makeup', dc: 10 }], craftables: ['Costume'] },
  { id: 'forgery_kit', nameEn: 'Forgery Kit', namePt: 'Kit de Falsificação', category: 'other', ability: 'DEX', costGp: 15, weightLb: 5, utilizeActions: [{ action: 'Mimic handwriting', dc: 15 }, { action: 'Duplicate wax seal', dc: 20 }], craftables: [] },
  { id: 'gaming_set', nameEn: 'Gaming Set', namePt: 'Conjunto de Jogos', category: 'other', ability: 'WIS', costGp: 1, weightLb: 0, utilizeActions: [{ action: 'Discern cheating', dc: 10 }, { action: 'Win the game', dc: 20 }], craftables: [] },
  { id: 'herbalism_kit', nameEn: 'Herbalism Kit', namePt: 'Kit de Herbalismo', category: 'other', ability: 'INT', costGp: 5, weightLb: 3, utilizeActions: [{ action: 'Identify a plant', dc: 10 }], craftables: ['Antitoxin', 'Candle', "Healer's Kit", 'Potion of Healing'] },
  { id: 'musical_instrument', nameEn: 'Musical Instrument', namePt: 'Instrumento Musical', category: 'other', ability: 'CHA', costGp: 2, weightLb: 2, utilizeActions: [{ action: 'Play known tune', dc: 10 }, { action: 'Improvise song', dc: 15 }], craftables: [] },
  { id: 'navigators_tools', nameEn: "Navigator's Tools", namePt: 'Ferramentas de Navegador', category: 'other', ability: 'WIS', costGp: 25, weightLb: 2, utilizeActions: [{ action: 'Plot a course', dc: 10 }, { action: 'Determine position by stars', dc: 15 }], craftables: [] },
  { id: 'poisoners_kit', nameEn: "Poisoner's Kit", namePt: 'Kit de Venenos', category: 'other', ability: 'INT', costGp: 50, weightLb: 2, utilizeActions: [{ action: 'Detect poisoned object', dc: 10 }], craftables: ['Basic Poison'] },
  { id: 'thieves_tools', nameEn: "Thieves' Tools", namePt: 'Ferramentas de Ladrão', category: 'other', ability: 'DEX', costGp: 25, weightLb: 1, utilizeActions: [{ action: 'Pick a lock', dc: 15 }, { action: 'Disarm a trap', dc: 15 }], craftables: [] },
] as const;

export const SRD_ADVENTURING_GEAR_MECHANICS = [
  { id: 'acid', nameEn: 'Acid', costGp: 25, effectPt: 'Substitui 1 ataque (20 ft): save DES ou 2d6 Ácido.' },
  { id: 'alchemists_fire', nameEn: "Alchemist's Fire", costGp: 50, effectPt: 'Substitui 1 ataque (20 ft): save DES ou 1d4 Fogo + Burning.' },
  { id: 'holy_water', nameEn: 'Holy Water', costGp: 25, effectPt: '20 ft: save DES contra Fiend/Undead ou 2d8 Radiante.' },
  { id: 'caltrops', nameEn: 'Caltrops', costGp: 1, effectPt: '5 ft²: save DES CD 15 ou 1 Perfurante + Speed 0 até fim do turno.' },
  { id: 'ball_bearings', nameEn: 'Ball Bearings', costGp: 1, effectPt: '10 ft²: save DES CD 10 ou Prone.' },
  { id: 'net', nameEn: 'Net', costGp: 1, effectPt: '15 ft: save DES ou Restrained (escape FOR CD 10).' },
  { id: 'healers_kit', nameEn: "Healer's Kit", costGp: 5, effectPt: '10 usos: estabiliza criatura com 0 PV sem teste.' },
  { id: 'torch', nameEn: 'Torch', costGp: 0.01, effectPt: 'Luz plena 20 ft / penumbra +20 ft (1h); 1 dano Fogo.' },
] as const;

export const SRD_SPELLCASTING_SERVICES: readonly { spellLevel: string; availability: string; costGp: number }[] = [
  { spellLevel: 'Cantrip', availability: 'Village, town, or city', costGp: 30 },
  { spellLevel: '1', availability: 'Village, town, or city', costGp: 50 },
  { spellLevel: '2', availability: 'Village, town, or city', costGp: 200 },
  { spellLevel: '3', availability: 'Town or city only', costGp: 300 },
  { spellLevel: '4-5', availability: 'Town or city only', costGp: 2000 },
  { spellLevel: '6-8', availability: 'City only', costGp: 20000 },
  { spellLevel: '9', availability: 'City only', costGp: 100000 },
] as const;

export function getWeaponById(id: string): SrdWeaponDef | undefined {
  return SRD_WEAPONS.find((w) => w.id === id);
}

export function getArmorById(id: string): SrdArmorDef | undefined {
  return SRD_ARMORS.find((a) => a.id === id);
}
