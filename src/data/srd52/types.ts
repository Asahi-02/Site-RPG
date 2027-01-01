/**
 * Core strict TypeScript types for D&D 5.5 (SRD 5.2) rules engine.
 * Preserves canonical English SRD 5.2 IDs alongside PT-BR UI display names.
 */

export type SrdAbility = 'STR' | 'DEX' | 'CON' | 'INT' | 'WIS' | 'CHA';

export const SRD_ABILITIES: readonly SrdAbility[] = [
  'STR',
  'DEX',
  'CON',
  'INT',
  'WIS',
  'CHA',
] as const;

export const SRD_ABILITY_PT: Record<SrdAbility, string> = {
  STR: 'Força',
  DEX: 'Destreza',
  CON: 'Constituição',
  INT: 'Inteligência',
  WIS: 'Sabedoria',
  CHA: 'Carisma',
};

export const SRD_ABILITY_SHORT_PT: Record<SrdAbility, 'FOR' | 'DES' | 'CON' | 'INT' | 'SAB' | 'CAR'> = {
  STR: 'FOR',
  DEX: 'DES',
  CON: 'CON',
  INT: 'INT',
  WIS: 'SAB',
  CHA: 'CAR',
};

export const PT_TO_SRD_ABILITY: Record<'FOR' | 'DES' | 'CON' | 'INT' | 'SAB' | 'CAR', SrdAbility> = {
  FOR: 'STR',
  DES: 'DEX',
  CON: 'CON',
  INT: 'INT',
  SAB: 'WIS',
  CAR: 'CHA',
};

export type SrdSkill =
  | 'acrobatics'
  | 'animal_handling'
  | 'arcana'
  | 'athletics'
  | 'deception'
  | 'history'
  | 'insight'
  | 'intimidation'
  | 'investigation'
  | 'medicine'
  | 'nature'
  | 'perception'
  | 'performance'
  | 'persuasion'
  | 'religion'
  | 'sleight_of_hand'
  | 'stealth'
  | 'survival';

export type SrdDamageType =
  | 'Acid'
  | 'Bludgeoning'
  | 'Cold'
  | 'Fire'
  | 'Force'
  | 'Lightning'
  | 'Necrotic'
  | 'Piercing'
  | 'Poison'
  | 'Psychic'
  | 'Radiant'
  | 'Slashing'
  | 'Thunder';

export type SrdConditionId =
  | 'blinded'
  | 'charmed'
  | 'deafened'
  | 'exhaustion'
  | 'frightened'
  | 'grappled'
  | 'incapacitated'
  | 'invisible'
  | 'paralyzed'
  | 'petrified'
  | 'poisoned'
  | 'prone'
  | 'restrained'
  | 'stunned'
  | 'unconscious';

export type SrdActionId =
  | 'attack'
  | 'dash'
  | 'disengage'
  | 'dodge'
  | 'help'
  | 'hide'
  | 'influence'
  | 'magic'
  | 'ready'
  | 'search'
  | 'study'
  | 'utilize';

export type SrdWeaponMasteryId =
  | 'cleave'
  | 'graze'
  | 'nick'
  | 'push'
  | 'sap'
  | 'slow'
  | 'topple'
  | 'vex';

export type SrdCoverLevel = 'none' | 'half' | 'three_quarters' | 'total';

export type SrdProficiencyMode = 'none' | 'half' | 'proficient' | 'expertise';

export type SrdD20TestKind = 'ability_check' | 'saving_throw' | 'attack_roll' | 'death_save';

export type SrdAoeShape = 'Cone' | 'Cube' | 'Cylinder' | 'Emanation' | 'Line' | 'Sphere';

export type SrdSpellSchool =
  | 'Abjuration'
  | 'Conjuration'
  | 'Divination'
  | 'Enchantment'
  | 'Evocation'
  | 'Illusion'
  | 'Necromancy'
  | 'Transmutation';

export type SrdSize = 'Tiny' | 'Small' | 'Medium' | 'Large' | 'Huge' | 'Gargantuan';

export type SrdCreatureType =
  | 'Aberration'
  | 'Beast'
  | 'Celestial'
  | 'Construct'
  | 'Dragon'
  | 'Elemental'
  | 'Fey'
  | 'Fiend'
  | 'Giant'
  | 'Humanoid'
  | 'Monstrosity'
  | 'Ooze'
  | 'Plant'
  | 'Undead';

export type SrdHookName =
  | 'onInitiativeRoll'
  | 'onTurnStart'
  | 'onTurnEnd'
  | 'onBeforeD20Test'
  | 'onAfterD20Test'
  | 'onAttackRoll'
  | 'onAttackHit'
  | 'onAttackMiss'
  | 'onDamagePipeline'
  | 'onConcentrationCheck'
  | 'onDropToZeroHP'
  | 'onSpellCast'
  | 'onSpellEnd'
  | 'onShortRest'
  | 'onLongRest';

export interface SrdEffectContext {
  actorId: string;
  actorName?: string;
  level: number;
  abilities: Record<SrdAbility, number>;
  hp: number;
  maxHp: number;
  tempHp: number;
  speedFt: number;
  exhaustionLevel: number;
  conditions: SrdConditionId[];
  concentratingSpellId: string | null;
  heroicInspiration: boolean;
  /** Tracks whether a spell with a Spell Slot has already been cast this turn. */
  spellSlotCastThisTurn: boolean;
  /** Overchannel count since last Long Rest (Wizard Evoker). */
  overchannelUsesToday: number;
  /** Generic flags/counters used by class/species/spell hooks. */
  flags: Record<string, boolean | number | string>;
}

export interface SrdDamageAdjustment {
  flatDelta?: number;
  addResistance?: SrdDamageType;
  addVulnerability?: SrdDamageType;
  addImmunity?: SrdDamageType;
  ignoreResistance?: boolean;
  ignoreImmunity?: boolean;
  notes?: string[];
}

export interface SrdD20ModifierState {
  flatBonus: number;
  diceBonuses: Array<{ label: string; dice: string; sign: 1 | -1; value?: number }>;
  advantageSources: string[];
  disadvantageSources: string[];
  minRollFloor?: number;
  autoFail?: boolean;
  autoFailReason?: string;
  autoSuccess?: boolean;
  rerollOnOnes?: string[];
  rerollAvailable?: string[];
  notes: string[];
}

export interface SrdTurnState {
  skipMove: boolean;
  skipAction: boolean;
  skipBonusAction: boolean;
  skipReaction: boolean;
  forcedAction?: SrdActionId | null;
  limitOneOfMoveActionBonus?: boolean;
  blockSpells?: boolean;
  blockMagicAction?: boolean;
  healingDelta?: number;
  damageToApply?: Array<{ amount: number; type: SrdDamageType; source: string; ignoreResistImmunity?: boolean }>;
  conditionsToRemove?: SrdConditionId[];
  prompts?: Array<{ id: string; label: string; detail: string; rollFormula?: string }>;
  logs: string[];
}

export interface SrdHookPayloads {
  onInitiativeRoll: {
    ctx: SrdEffectContext;
    mod: SrdD20ModifierState;
    canSwapWithAlly: boolean;
    extraFirstRoundTurn: boolean;
  };
  onTurnStart: {
    ctx: SrdEffectContext;
    turn: SrdTurnState;
    rng?: () => number;
  };
  onTurnEnd: {
    ctx: SrdEffectContext;
    turn: SrdTurnState;
    rng?: () => number;
  };
  onBeforeD20Test: {
    ctx: SrdEffectContext;
    kind: SrdD20TestKind;
    ability: SrdAbility;
    skill?: SrdSkill;
    dc?: number;
    mod: SrdD20ModifierState;
  };
  onAfterD20Test: {
    ctx: SrdEffectContext;
    kind: SrdD20TestKind;
    ability: SrdAbility;
    skill?: SrdSkill;
    rawChosen: number;
    rawDice: number[];
    total: number;
    dc?: number;
    succeeded?: boolean;
    overrideRawChosen?: number;
    overrideTotal?: number;
    overrideSucceeded?: boolean;
    logs: string[];
  };
  onAttackRoll: {
    ctx: SrdEffectContext;
    attackerIsUnseen: boolean;
    targetIsUnseen: boolean;
    isRanged: boolean;
    within5ftOfHostile: boolean;
    isLongRange: boolean;
    isMelee: boolean;
    cover: SrdCoverLevel;
    critThreshold: number;
    mod: SrdD20ModifierState;
  };
  onAttackHit: {
    ctx: SrdEffectContext;
    targetId: string;
    isCritical: boolean;
    weaponMastery?: SrdWeaponMasteryId;
    bonusDamageDice: string[];
    extraConditions: SrdConditionId[];
    logs: string[];
  };
  onAttackMiss: {
    ctx: SrdEffectContext;
    targetId: string;
    weaponMastery?: SrdWeaponMasteryId;
    grazeDamage: number;
    logs: string[];
  };
  onDamagePipeline: {
    ctx: SrdEffectContext;
    source: string;
    damageType: SrdDamageType;
    rawDamage: number;
    isSpell: boolean;
    adjustment: SrdDamageAdjustment;
    logs: string[];
  };
  onConcentrationCheck: {
    ctx: SrdEffectContext;
    spellId: string;
    damageTaken: number;
    dc: number;
    advantageSources: string[];
    cannotBreakFromDamage: boolean;
    logs: string[];
  };
  onDropToZeroHP: {
    ctx: SrdEffectContext;
    damageDealt: number;
    excessDamage: number;
    isMeleeNonLethal: boolean;
    preventedToHp: number | null;
    instantDeath: boolean;
    stable: boolean;
    logs: string[];
  };
  onSpellCast: {
    ctx: SrdEffectContext;
    spellId: string;
    spellLevel: number;
    usedSpellSlot: boolean;
    isBonusAction: boolean;
    isQuickened: boolean;
    isEvocationWizard?: boolean;
    useOverchannel?: boolean;
    blocked: boolean;
    blockReason?: string;
    selfDamage?: { amount: number; type: SrdDamageType; ignoreResistImmunity: boolean };
    logs: string[];
  };
  onSpellEnd: {
    ctx: SrdEffectContext;
    spellId: string;
    applyEffectIds: string[];
    logs: string[];
  };
  onShortRest: {
    ctx: SrdEffectContext;
    exhaustionReduced: number;
    restoredFeatures: string[];
    logs: string[];
  };
  onLongRest: {
    ctx: SrdEffectContext;
    exhaustionReduced: number;
    isElvenTrance: boolean;
    requiredHours: number;
    restoredFeatures: string[];
    logs: string[];
  };
}

export interface RuleEffect {
  id: string;
  nameEn: string;
  namePt: string;
  source: string;
  priority?: number;
  hooks: {
    [K in SrdHookName]?: (payload: SrdHookPayloads[K]) => void;
  };
}

/** Exact CC-BY-4.0 legal attribution required by page 1 of SRD_CC_v5.2.pdf */
export const SRD_52_LICENSE_ATTRIBUTION =
  'This work includes material from the System Reference Document 5.2 ("SRD 5.2") by Wizards of the Coast LLC, available at https://www.dndbeyond.com/srd. The SRD 5.2 is licensed under the Creative Commons Attribution 4.0 International License, available at https://creativecommons.org/licenses/by/4.0/legalcode.';
