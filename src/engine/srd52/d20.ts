/**
 * Unified SRD 5.2 D20 Test engine (pp. 6-8):
 * - Ability Checks, Saving Throws, Attack Rolls, Death Saves
 * - Non-stacking Advantage / Disadvantage with total cancellation
 * - Reroll / replacement affects ONLY 1 of the two dice under Adv/Disadv
 * - Natural 20/1 auto-hit/miss + Critical Hit on Attack Rolls
 * - Heroic Inspiration (max 1, can transfer excess to ally)
 */

import type {
  SrdAbility,
  SrdD20ModifierState,
  SrdD20TestKind,
  SrdEffectContext,
  SrdProficiencyMode,
  SrdSkill,
} from '../../data/srd52/types';
import { EffectBus } from './effectBus';
import { abilityMod, applyProficiency, proficiencyBonus, rollDiceFormula, rollSingleDie } from './math';

export interface D20TestInput {
  ctx: SrdEffectContext;
  bus?: EffectBus;
  kind: SrdD20TestKind;
  ability: SrdAbility;
  skill?: SrdSkill;
  proficiencyMode?: SrdProficiencyMode;
  dcOrAc?: number;
  advantageSources?: string[];
  disadvantageSources?: string[];
  bonusFlat?: number;
  critThreshold?: number;
  /** Which die index (0 or 1) to replace if rerolling under Adv/Disadv (defaults to the worse die). */
  rerollDieIndex?: 0 | 1;
  spendHeroicInspiration?: boolean;
  /** Optional deterministic RNG for unit tests. */
  rng?: () => number;
}

export interface D20TestResult {
  kind: SrdD20TestKind;
  ability: SrdAbility;
  skill?: SrdSkill;
  advantageState: 'normal' | 'advantage' | 'disadvantage';
  rawDice: number[];
  rerolledDice: Array<{ index: number; from: number; to: number; reason: string }>;
  rawChosen: number;
  abilityModifier: number;
  proficiencyApplied: number;
  exhaustionPenalty: number;
  bonusFlat: number;
  bonusDiceTotal: number;
  total: number;
  target: number | null;
  isCriticalHit: boolean;
  isNaturalOne: boolean;
  isNaturalTwenty: boolean;
  succeeded: boolean | null;
  heroicInspirationSpent: boolean;
  logs: string[];
}

export function resolveAdvantageState(
  advSources: string[],
  disSources: string[],
): 'normal' | 'advantage' | 'disadvantage' {
  const hasAdv = advSources.length > 0;
  const hasDis = disSources.length > 0;
  // SRD 5.2 p. 7: Any combination of Advantage + Disadvantage cancels out completely.
  if (hasAdv && hasDis) return 'normal';
  if (hasAdv) return 'advantage';
  if (hasDis) return 'disadvantage';
  return 'normal';
}

export function resolveD20Test(input: D20TestInput): D20TestResult {
  const rng = input.rng ?? Math.random;
  const logs: string[] = [];
  const modState: SrdD20ModifierState = {
    flatBonus: input.bonusFlat ?? 0,
    diceBonuses: [],
    advantageSources: [...(input.advantageSources ?? [])],
    disadvantageSources: [...(input.disadvantageSources ?? [])],
    notes: [],
  };

  // Apply 2024 Exhaustion penalty (-2 * level to ALL D20 Tests)
  const exhaustionPenalty = input.ctx.exhaustionLevel > 0 ? -2 * Math.min(6, input.ctx.exhaustionLevel) : 0;
  if (exhaustionPenalty !== 0) {
    modState.notes.push(`Exaustão Nv.${input.ctx.exhaustionLevel}: ${exhaustionPenalty} no teste.`);
  }

  // Wire proficiency flag for Reliable Talent
  input.ctx.flags.currentCheckProficient =
    input.proficiencyMode === 'proficient' || input.proficiencyMode === 'expertise';

  if (input.bus) {
    input.bus.emit('onBeforeD20Test', {
      ctx: input.ctx,
      kind: input.kind,
      ability: input.ability,
      skill: input.skill,
      dc: input.dcOrAc,
      mod: modState,
    });
  }

  const advantageState = resolveAdvantageState(
    modState.advantageSources,
    modState.disadvantageSources,
  );

  // Roll 1d20 or 2d20
  const rawDice =
    advantageState === 'normal'
      ? [rollSingleDie(20, rng)]
      : [rollSingleDie(20, rng), rollSingleDie(20, rng)];

  const rerolledDice: D20TestResult['rerolledDice'] = [];

  const pickIndex = (dice: number[]): 0 | 1 => {
    if (dice.length === 1) return 0;
    if (advantageState === 'advantage') return dice[0] >= dice[1] ? 0 : 1;
    return dice[0] <= dice[1] ? 0 : 1;
  };

  // SRD 5.2 p. 7: When rerolling under Adv/Disadv, reroll ONLY ONE die!
  if (modState.rerollOnOnes && modState.rerollOnOnes.length > 0) {
    const oneIdx = rawDice.findIndex((d) => d === 1);
    if (oneIdx >= 0) {
      const targetIdx = input.rerollDieIndex !== undefined && rawDice[input.rerollDieIndex] === 1
        ? input.rerollDieIndex
        : oneIdx;
      const oldVal = rawDice[targetIdx];
      const newVal = rollSingleDie(20, rng);
      rawDice[targetIdx] = newVal;
      rerolledDice.push({
        index: targetIdx,
        from: oldVal,
        to: newVal,
        reason: modState.rerollOnOnes[0],
      });
      logs.push(`${modState.rerollOnOnes[0]}: rerrolou 1 → ${newVal} (apenas 1 dado).`);
    }
  }

  // Heroic Inspiration reroll (affects ONLY 1 die)
  let heroicInspirationSpent = false;
  if (input.spendHeroicInspiration && input.ctx.heroicInspiration) {
    const targetIdx: number =
      rawDice.length === 1
        ? 0
        : input.rerollDieIndex !== undefined
          ? input.rerollDieIndex
          : rawDice[0] <= rawDice[1]
            ? 0
            : 1;
    const oldVal = rawDice[targetIdx];
    const newVal = rollSingleDie(20, rng);
    rawDice[targetIdx] = newVal;
    input.ctx.heroicInspiration = false;
    heroicInspirationSpent = true;
    rerolledDice.push({
      index: targetIdx,
      from: oldVal,
      to: newVal,
      reason: 'Heroic Inspiration',
    });
    logs.push(`Inspiração Heroica gasta: dado [${targetIdx}] rerrolado ${oldVal} → ${newVal}.`);
  }

  let rawChosen = rawDice[pickIndex(rawDice)];

  // Apply minimum roll floor (e.g., Reliable Talent)
  if (modState.minRollFloor && rawChosen < modState.minRollFloor) {
    logs.push(`Piso mínimo aplicado: ${rawChosen} → ${modState.minRollFloor}.`);
    rawChosen = modState.minRollFloor;
  }

  const pb = proficiencyBonus(input.ctx.level);
  const abMod = input.kind === 'death_save' ? 0 : abilityMod(input.ctx.abilities[input.ability]);
  const profApplied =
    input.kind === 'death_save' ? 0 : applyProficiency(pb, input.proficiencyMode ?? 'none');

  let bonusDiceTotal = 0;
  for (const db of modState.diceBonuses) {
    const r = db.value !== undefined ? db.value : rollDiceFormula(db.dice, rng).total;
    const signed = db.sign * r;
    bonusDiceTotal += signed;
    logs.push(`${db.label} (${db.sign > 0 ? '+' : '-'}${db.dice}): ${signed >= 0 ? '+' : ''}${signed}.`);
  }

  let total = rawChosen + abMod + profApplied + modState.flatBonus + bonusDiceTotal + exhaustionPenalty;
  const target = input.dcOrAc ?? null;
  const critThreshold = input.critThreshold ?? 20;
  const isNaturalTwenty = rawChosen === 20;
  const isNaturalOne = rawChosen === 1;
  const isCriticalHit = input.kind === 'attack_roll' && rawChosen >= critThreshold;

  let succeeded: boolean | null = null;
  if (modState.autoFail) {
    succeeded = false;
    if (modState.autoFailReason) logs.push(modState.autoFailReason);
  } else if (modState.autoSuccess) {
    succeeded = true;
  } else if (input.kind === 'attack_roll') {
    if (isNaturalOne) succeeded = false;
    else if (isCriticalHit || isNaturalTwenty) succeeded = true;
    else if (target !== null) succeeded = total >= target;
  } else if (target !== null) {
    succeeded = total >= target;
  }

  if (input.bus) {
    const after = input.bus.emit('onAfterD20Test', {
      ctx: input.ctx,
      kind: input.kind,
      ability: input.ability,
      skill: input.skill,
      rawChosen,
      rawDice: [...rawDice],
      total,
      dc: target ?? undefined,
      succeeded: succeeded ?? undefined,
      logs: [],
    });
    if (after.overrideRawChosen !== undefined) rawChosen = after.overrideRawChosen;
    if (after.overrideTotal !== undefined) total = after.overrideTotal;
    if (after.overrideSucceeded !== undefined) succeeded = after.overrideSucceeded;
    logs.push(...after.logs);
  }

  return {
    kind: input.kind,
    ability: input.ability,
    skill: input.skill,
    advantageState,
    rawDice,
    rerolledDice,
    rawChosen,
    abilityModifier: abMod,
    proficiencyApplied: profApplied,
    exhaustionPenalty,
    bonusFlat: modState.flatBonus,
    bonusDiceTotal,
    total,
    target,
    isCriticalHit,
    isNaturalOne,
    isNaturalTwenty,
    succeeded,
    heroicInspirationSpent,
    logs: [...modState.notes, ...logs],
  };
}

/**
 * Grant Heroic Inspiration (SRD 5.2 p. 8): max 1 per creature;
 * if already held, returns { granted: false, canTransferToAlly: true }.
 */
export function grantHeroicInspiration(ctx: SrdEffectContext): {
  granted: boolean;
  canTransferToAlly: boolean;
} {
  if (ctx.heroicInspiration) {
    return { granted: false, canTransferToAlly: true };
  }
  ctx.heroicInspiration = true;
  return { granted: true, canTransferToAlly: false };
}

/** Compute attack damage roll, doubling ALL damage dice (NOT flat modifiers) on Critical Hit. */
export function rollAttackDamage(
  diceTerms: string[],
  flatModifier: number,
  isCritical: boolean,
  rng: () => number = Math.random,
): { total: number; diceRolls: number[]; flatModifier: number; isCritical: boolean } {
  const diceRolls: number[] = [];
  for (const term of diceTerms) {
    const r = rollDiceFormula(term, rng, isCritical);
    diceRolls.push(...r.dice);
    if (r.dice.length === 0 && r.modifier !== 0) {
      flatModifier += r.modifier;
    }
  }
  const sumDice = diceRolls.reduce((a, b) => a + b, 0);
  return {
    total: Math.max(0, sumDice + flatModifier),
    diceRolls,
    flatModifier,
    isCritical,
  };
}
