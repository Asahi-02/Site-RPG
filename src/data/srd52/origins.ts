/**
 * Official SRD 5.2 Character Origins (pp. 83-86, 192):
 * - 4 Official Backgrounds + Custom Background Builder (p. 192)
 * - 9 Official Species with all lineages / legacies / ancestries
 * - Standard (d12) & Rare Languages, 9 Alignments, d100 Trinkets
 */

import trinketsData from './generated/trinkets.json';
import type { SrdAbility, SrdDamageType, SrdSize, SrdSkill } from './types';

export interface SrdTrinket {
  roll: string;
  id: string;
  textEn: string;
}

export const SRD_TRINKETS: readonly SrdTrinket[] = trinketsData as SrdTrinket[];

export interface SrdBackgroundDef {
  id: string;
  nameEn: string;
  namePt: string;
  eligibleAbilities: [SrdAbility, SrdAbility, SrdAbility];
  originFeatId: string;
  skills: [SrdSkill, SrdSkill];
  tool: string;
  equipmentOptionA: string[];
  startingGoldOptionA: number;
  startingGoldOptionB: number;
  isCustom?: boolean;
}

/** Exact SRD 5.2 Backgrounds (p. 83). */
export const SRD_BACKGROUNDS: readonly SrdBackgroundDef[] = [
  {
    id: 'acolyte',
    nameEn: 'Acolyte',
    namePt: 'Acólito',
    eligibleAbilities: ['INT', 'WIS', 'CHA'],
    originFeatId: 'magic_initiate_cleric',
    skills: ['insight', 'religion'],
    tool: "Calligrapher's Supplies",
    equipmentOptionA: ["Calligrapher's Supplies", 'Book (prayers)', 'Holy Symbol', 'Parchment (10 sheets)', 'Robe'],
    startingGoldOptionA: 8,
    startingGoldOptionB: 50,
  },
  {
    id: 'criminal',
    nameEn: 'Criminal',
    namePt: 'Criminoso',
    eligibleAbilities: ['DEX', 'CON', 'INT'],
    originFeatId: 'alert',
    skills: ['sleight_of_hand', 'stealth'],
    tool: "Thieves' Tools",
    equipmentOptionA: ['Dagger (2)', "Thieves' Tools", 'Crowbar', 'Pouch (2)', "Traveler's Clothes"],
    startingGoldOptionA: 16,
    startingGoldOptionB: 50,
  },
  {
    id: 'sage',
    nameEn: 'Sage',
    namePt: 'Sábio',
    eligibleAbilities: ['CON', 'INT', 'WIS'],
    originFeatId: 'magic_initiate_wizard',
    skills: ['arcana', 'history'],
    tool: "Calligrapher's Supplies",
    equipmentOptionA: ['Quarterstaff', "Calligrapher's Supplies", 'Book (history)', 'Parchment (8 sheets)', 'Robe'],
    startingGoldOptionA: 8,
    startingGoldOptionB: 50,
  },
  {
    id: 'soldier',
    nameEn: 'Soldier',
    namePt: 'Soldado',
    eligibleAbilities: ['STR', 'DEX', 'CON'],
    originFeatId: 'savage_attacker',
    skills: ['athletics', 'intimidation'],
    tool: 'Gaming Set (choose one)',
    equipmentOptionA: ['Spear', 'Shortbow', 'Arrows (20)', 'Gaming Set', "Healer's Kit", 'Quiver', "Traveler's Clothes"],
    startingGoldOptionA: 14,
    startingGoldOptionB: 50,
  },
] as const;

/** Custom Background creator per SRD 5.2 Gameplay Toolbox (p. 192). */
export function createCustomBackground(params: {
  id?: string;
  namePt: string;
  eligibleAbilities: [SrdAbility, SrdAbility, SrdAbility];
  originFeatId: string;
  skills: [SrdSkill, SrdSkill];
  tool: string;
}): SrdBackgroundDef {
  const uniqueAbilities = new Set(params.eligibleAbilities);
  if (uniqueAbilities.size !== 3) {
    throw new Error('Custom background must choose 3 distinct ability scores.');
  }
  if (params.skills[0] === params.skills[1]) {
    throw new Error('Custom background must choose 2 distinct skills.');
  }
  return {
    id: params.id ?? 'custom_background',
    nameEn: params.namePt,
    namePt: params.namePt,
    eligibleAbilities: params.eligibleAbilities,
    originFeatId: params.originFeatId,
    skills: params.skills,
    tool: params.tool,
    equipmentOptionA: [],
    startingGoldOptionA: 50,
    startingGoldOptionB: 50,
    isCustom: true,
  };
}

export interface DraconicAncestor {
  id: string;
  nameEn: string;
  namePt: string;
  damageType: SrdDamageType;
}

export const DRACONIC_ANCESTORS: readonly DraconicAncestor[] = [
  { id: 'black', nameEn: 'Black', namePt: 'Negro', damageType: 'Acid' },
  { id: 'blue', nameEn: 'Blue', namePt: 'Azul', damageType: 'Lightning' },
  { id: 'brass', nameEn: 'Brass', namePt: 'Latão', damageType: 'Fire' },
  { id: 'bronze', nameEn: 'Bronze', namePt: 'Bronze', damageType: 'Lightning' },
  { id: 'copper', nameEn: 'Copper', namePt: 'Cobre', damageType: 'Acid' },
  { id: 'gold', nameEn: 'Gold', namePt: 'Ouro', damageType: 'Fire' },
  { id: 'green', nameEn: 'Green', namePt: 'Verde', damageType: 'Poison' },
  { id: 'red', nameEn: 'Red', namePt: 'Vermelho', damageType: 'Fire' },
  { id: 'silver', nameEn: 'Silver', namePt: 'Prata', damageType: 'Cold' },
  { id: 'white', nameEn: 'White', namePt: 'Branco', damageType: 'Cold' },
] as const;

export interface SrdLineageOption {
  id: string;
  nameEn: string;
  namePt: string;
  level1Benefit: string;
  level3Spell?: string;
  level5Spell?: string;
  darkvisionFt?: number;
  speedFt?: number;
  resistance?: SrdDamageType;
}

export const ELVEN_LINEAGES: readonly SrdLineageOption[] = [
  { id: 'drow', nameEn: 'Drow', namePt: 'Drow', level1Benefit: 'Darkvision 120 ft; Dancing Lights cantrip', level3Spell: 'faerie_fire', level5Spell: 'darkness', darkvisionFt: 120 },
  { id: 'high_elf', nameEn: 'High Elf', namePt: 'Alto Elfo', level1Benefit: 'Prestidigitation cantrip (swappable on Long Rest)', level3Spell: 'detect_magic', level5Spell: 'misty_step' },
  { id: 'wood_elf', nameEn: 'Wood Elf', namePt: 'Elfo da Floresta', level1Benefit: 'Speed 35 ft; Druidcraft cantrip', level3Spell: 'longstrider', level5Spell: 'pass_without_trace', speedFt: 35 },
] as const;

export const GNOMISH_LINEAGES: readonly SrdLineageOption[] = [
  { id: 'forest_gnome', nameEn: 'Forest Gnome', namePt: 'Gnomo da Floresta', level1Benefit: 'Minor Illusion cantrip; Speak with Animals always prepared (PB/Long Rest free)' },
  { id: 'rock_gnome', nameEn: 'Rock Gnome', namePt: 'Gnomo das Rochas', level1Benefit: 'Mending & Prestidigitation cantrips; Clockwork devices (max 3)' },
] as const;

export const GIANT_ANCESTRIES: readonly SrdLineageOption[] = [
  { id: 'cloud_giant', nameEn: "Cloud's Jaunt", namePt: 'Salto das Nuvens (Gigante das Nuvens)', level1Benefit: 'Bonus Action: teleporte até 30 ft (PB/Long Rest).' },
  { id: 'fire_giant', nameEn: "Fire's Burn", namePt: 'Queima Ígnea (Gigante do Fogo)', level1Benefit: 'Ao acertar ataque: +1d10 dano de Fogo (PB/Long Rest).' },
  { id: 'frost_giant', nameEn: "Frost's Chill", namePt: 'Frio Glacial (Gigante do Gelo)', level1Benefit: 'Ao acertar ataque: +1d6 dano de Frio e -10 ft Speed (PB/Long Rest).' },
  { id: 'hill_giant', nameEn: "Hill's Tumble", namePt: 'Queda da Colina (Gigante da Colina)', level1Benefit: 'Ao acertar alvo Grande ou menor: condição Prone (PB/Long Rest).' },
  { id: 'stone_giant', nameEn: "Stone's Endurance", namePt: 'Resistência da Pedra (Gigante da Pedra)', level1Benefit: 'Reação ao sofrer dano: reduz 1d12 + mod CON (PB/Long Rest).' },
  { id: 'storm_giant', nameEn: "Storm's Thunder", namePt: 'Trovão da Tempestade (Gigante da Tempestade)', level1Benefit: 'Reação ao sofrer dano até 60 ft: causa 1d8 dano Trovejante (PB/Long Rest).' },
] as const;

export const FIENDISH_LEGACIES: readonly SrdLineageOption[] = [
  { id: 'abyssal', nameEn: 'Abyssal', namePt: 'Abissal', level1Benefit: 'Resistência a Veneno; truque Poison Spray', level3Spell: 'ray_of_sickness', level5Spell: 'hold_person', resistance: 'Poison' },
  { id: 'chthonic', nameEn: 'Chthonic', namePt: 'Ctônico', level1Benefit: 'Resistência a Necrótico; truque Chill Touch', level3Spell: 'false_life', level5Spell: 'ray_of_enfeeblement', resistance: 'Necrotic' },
  { id: 'infernal', nameEn: 'Infernal', namePt: 'Infernal', level1Benefit: 'Resistência a Fogo; truque Fire Bolt', level3Spell: 'hellish_rebuke', level5Spell: 'darkness', resistance: 'Fire' },
] as const;

export type SrdSpeciesId =
  | 'dragonborn'
  | 'dwarf'
  | 'elf'
  | 'gnome'
  | 'goliath'
  | 'halfling'
  | 'human'
  | 'orc'
  | 'tiefling';

export interface SrdSpeciesDef {
  id: SrdSpeciesId;
  nameEn: string;
  namePt: string;
  sizes: SrdSize[];
  speedFt: number;
  darkvisionFt: number;
  hpPerLevelBonus: number;
  traits: string[];
  effectIds: string[];
  subOptionsLabel?: string;
  subOptions?: readonly SrdLineageOption[] | readonly DraconicAncestor[];
}

/** All 9 Official SRD 5.2 Species (pp. 84-86). */
export const SRD_SPECIES: readonly SrdSpeciesDef[] = [
  {
    id: 'dragonborn',
    nameEn: 'Dragonborn',
    namePt: 'Draconato',
    sizes: ['Medium'],
    speedFt: 30,
    darkvisionFt: 60,
    hpPerLevelBonus: 0,
    traits: ['Draconic Ancestry (10 tipos)', 'Breath Weapon (1d10→4d10, PB/Long Rest)', 'Damage Resistance', 'Darkvision 60 ft', 'Draconic Flight (Nv. 5)'],
    effectIds: [],
    subOptionsLabel: 'Ancestralidade Dracônica',
    subOptions: DRACONIC_ANCESTORS,
  },
  {
    id: 'dwarf',
    nameEn: 'Dwarf',
    namePt: 'Anão',
    sizes: ['Medium'],
    speedFt: 30,
    darkvisionFt: 120,
    hpPerLevelBonus: 1,
    traits: ['Darkvision 120 ft', 'Dwarven Resilience (Resistência a Veneno + Vantagem)', 'Dwarven Toughness (+1 PV/nível)', 'Stonecunning (Tremorsense 60 ft, PB/Long Rest)'],
    effectIds: [],
  },
  {
    id: 'elf',
    nameEn: 'Elf',
    namePt: 'Elfo',
    sizes: ['Medium'],
    speedFt: 30,
    darkvisionFt: 60,
    hpPerLevelBonus: 0,
    traits: ['Darkvision 60 ft', 'Elven Lineage (Drow/High/Wood)', 'Fey Ancestry (Vantagem vs Charmed)', 'Keen Senses', 'Trance (Long Rest 4h)'],
    effectIds: ['elven_trance'],
    subOptionsLabel: 'Linhagem Élfica',
    subOptions: ELVEN_LINEAGES,
  },
  {
    id: 'gnome',
    nameEn: 'Gnome',
    namePt: 'Gnomo',
    sizes: ['Small'],
    speedFt: 30,
    darkvisionFt: 60,
    hpPerLevelBonus: 0,
    traits: ['Darkvision 60 ft', 'Gnomish Cunning (Vantagem em saves INT/SAB/CAR)', 'Gnomish Lineage (Forest/Rock)'],
    effectIds: [],
    subOptionsLabel: 'Linhagem Gnômica',
    subOptions: GNOMISH_LINEAGES,
  },
  {
    id: 'goliath',
    nameEn: 'Goliath',
    namePt: 'Golias',
    sizes: ['Medium'],
    speedFt: 35,
    darkvisionFt: 0,
    hpPerLevelBonus: 0,
    traits: ['Speed 35 ft', 'Giant Ancestry (6 opções, PB/Long Rest)', 'Large Form (Nv. 5, +10 ft Speed + Vantagem FOR)', 'Powerful Build'],
    effectIds: [],
    subOptionsLabel: 'Ancestralidade Gigante',
    subOptions: GIANT_ANCESTRIES,
  },
  {
    id: 'halfling',
    nameEn: 'Halfling',
    namePt: 'Halfling',
    sizes: ['Small'],
    speedFt: 30,
    darkvisionFt: 0,
    hpPerLevelBonus: 0,
    traits: ['Brave (Vantagem vs Frightened)', 'Halfling Nimbleness', 'Luck (rerrola 1 natural em D20 Tests)', 'Naturally Stealthy'],
    effectIds: ['halfling_luck'],
  },
  {
    id: 'human',
    nameEn: 'Human',
    namePt: 'Humano',
    sizes: ['Medium', 'Small'],
    speedFt: 30,
    darkvisionFt: 0,
    hpPerLevelBonus: 0,
    traits: ['Resourceful (Heroic Inspiration no Long Rest)', 'Skillful (+1 perícia)', 'Versatile (+1 Origin Feat)'],
    effectIds: [],
  },
  {
    id: 'orc',
    nameEn: 'Orc',
    namePt: 'Orc',
    sizes: ['Medium'],
    speedFt: 30,
    darkvisionFt: 120,
    hpPerLevelBonus: 0,
    traits: ['Adrenaline Rush (Dash Bonus Action + Temp HP = PB)', 'Darkvision 120 ft', 'Relentless Endurance (1 PV em vez de 0, 1/Long Rest)'],
    effectIds: ['relentless_endurance'],
  },
  {
    id: 'tiefling',
    nameEn: 'Tiefling',
    namePt: 'Tiefling',
    sizes: ['Medium', 'Small'],
    speedFt: 30,
    darkvisionFt: 60,
    hpPerLevelBonus: 0,
    traits: ['Darkvision 60 ft', 'Fiendish Legacy (Abyssal/Chthonic/Infernal)', 'Otherworldly Presence (Thaumaturgy)'],
    effectIds: [],
    subOptionsLabel: 'Legado Infernal',
    subOptions: FIENDISH_LEGACIES,
  },
] as const;

export const SRD_STANDARD_LANGUAGES: readonly string[] = [
  'Common',
  'Common Sign Language',
  'Draconic',
  'Dwarvish',
  'Elvish',
  'Giant',
  'Gnomish',
  'Goblin',
  'Halfling',
  'Orc',
] as const;

export const SRD_RARE_LANGUAGES: readonly string[] = [
  'Abyssal',
  'Celestial',
  'Deep Speech',
  'Druidic',
  'Infernal',
  'Primordial',
  'Sylvan',
  "Thieves' Cant",
  'Undercommon',
] as const;

export const SRD_ALIGNMENTS: readonly { id: string; code: string; namePt: string; descPt: string }[] = [
  { id: 'LG', code: 'LG', namePt: 'Leal e Bom', descPt: 'Age pelo dever e proteção dos inocentes.' },
  { id: 'NG', code: 'NG', namePt: 'Neutro e Bom', descPt: 'Faz o melhor possível sem se prender a regras rígidas.' },
  { id: 'CG', code: 'CG', namePt: 'Caótico e Bom', descPt: 'Segue a própria consciência para combater a tirania.' },
  { id: 'LN', code: 'LN', namePt: 'Leal e Neutro', descPt: 'Valoriza ordem, lei e tradição acima de tudo.' },
  { id: 'N', code: 'N', namePt: 'Neutro', descPt: 'Busca equilíbrio ou evita extremos morais.' },
  { id: 'CN', code: 'CN', namePt: 'Caótico e Neutro', descPt: 'Prioriza liberdade pessoal e impulsos.' },
  { id: 'LE', code: 'LE', namePt: 'Leal e Mau', descPt: 'Busca poder metódico dentro de um código.' },
  { id: 'NE', code: 'NE', namePt: 'Neutro e Mau', descPt: 'Indiferente ao dano causado ao buscar seus interesses.' },
  { id: 'CE', code: 'CE', namePt: 'Caótico e Mau', descPt: 'Violence arbitrária guiada por ódio ou crueldade.' },
] as const;

export function getSpeciesById(id: string): SrdSpeciesDef | undefined {
  return SRD_SPECIES.find((s) => s.id === id);
}

export function getBackgroundById(id: string): SrdBackgroundDef | undefined {
  return SRD_BACKGROUNDS.find((b) => b.id === id);
}
