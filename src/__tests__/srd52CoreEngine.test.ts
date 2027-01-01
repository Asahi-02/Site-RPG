import { describe, expect, it } from 'vitest';
import type { SrdTurnState } from '../data/srd52/types';
import {
  CORE_RULE_EFFECTS,
  EffectBus,
  SRD_52_ACTIONS,
  abilityMod,
  applyDamagePipeline,
  applyProficiency,
  applyTemporaryHp,
  canCastSpellWithSlot,
  createEmptyEffectContext,
  evaluateAttackEnvironment,
  getCoverBonus,
  grantHeroicInspiration,
  proficiencyBonus,
  resolveConcentrationCheck,
  resolveD20Test,
  resolveDeathSave,
  resolveLongRest,
  resolveShortRest,
  rollAttackDamage,
  roundDown,
} from '../engine/srd52';

function seqRng(values: number[]): () => number {
  let i = 0;
  return () => values[Math.min(i++, values.length - 1)];
}

describe('SRD 5.2 Core Math & Proficiency', () => {
  it('computes ability modifiers across scores 1-30 and rounds down', () => {
    expect(abilityMod(1)).toBe(-5);
    expect(abilityMod(8)).toBe(-1);
    expect(abilityMod(10)).toBe(0);
    expect(abilityMod(15)).toBe(2);
    expect(abilityMod(20)).toBe(5);
    expect(abilityMod(30)).toBe(10);
    expect(roundDown(7 / 2)).toBe(3);
  });

  it('computes official proficiency bonus 1-30 and applies without stacking', () => {
    expect(proficiencyBonus(1)).toBe(2);
    expect(proficiencyBonus(4)).toBe(2);
    expect(proficiencyBonus(5)).toBe(3);
    expect(proficiencyBonus(9)).toBe(4);
    expect(proficiencyBonus(13)).toBe(5);
    expect(proficiencyBonus(17)).toBe(6);
    expect(proficiencyBonus(21)).toBe(7);
    expect(proficiencyBonus(25)).toBe(8);
    expect(proficiencyBonus(30)).toBe(9);
    expect(applyProficiency(3, 'half')).toBe(1);
    expect(applyProficiency(3, 'proficient')).toBe(3);
    expect(applyProficiency(3, 'expertise')).toBe(6);
  });
});

describe('SRD 5.2 Unified D20 Test & Hook Engine', () => {
  it('cancels any combination of advantage and disadvantage to normal 1d20', () => {
    const ctx = createEmptyEffectContext({ level: 1, abilities: { STR: 10, DEX: 14, CON: 10, INT: 10, WIS: 10, CHA: 10 } });
    const res = resolveD20Test({
      ctx,
      kind: 'attack_roll',
      ability: 'DEX',
      advantageSources: ['Flanqueio', 'Oculto'],
      disadvantageSources: ['Alcance Longo'],
      dcOrAc: 12,
      rng: seqRng([0.5]), // d20 = 11
    });
    expect(res.advantageState).toBe('normal');
    expect(res.rawDice).toHaveLength(1);
    expect(res.rawChosen).toBe(11);
    expect(res.total).toBe(13);
    expect(res.succeeded).toBe(true);
  });

  it('rerolls ONLY ONE die under Advantage/Disadvantage (Halfling Luck)', () => {
    const bus = new EffectBus().register(CORE_RULE_EFFECTS.halfling_luck);
    const ctx = createEmptyEffectContext({ level: 1 });
    // Roll 1 (0.0), 15 (0.7), then reroll 1 -> 18 (0.85)
    const res = resolveD20Test({
      ctx,
      bus,
      kind: 'ability_check',
      ability: 'DEX',
      advantageSources: ['Ajuda'],
      rng: seqRng([0.0, 0.7, 0.85]),
    });
    expect(res.rerolledDice).toHaveLength(1);
    expect(res.rawDice).toEqual([18, 15]);
    expect(res.rawChosen).toBe(18);
  });

  it('enforces Critical Hit doubling all dice only (not flat modifiers) and Natural 1 miss', () => {
    const ctx = createEmptyEffectContext({ level: 1 });
    const crit = resolveD20Test({ ctx, kind: 'attack_roll', ability: 'STR', dcOrAc: 30, rng: seqRng([0.99]) });
    expect(crit.isCriticalHit).toBe(true);
    expect(crit.succeeded).toBe(true);

    const dmg = rollAttackDamage(['1d8', '2d6'], 4, true, seqRng([0.5, 0.5, 0.5, 0.5, 0.5, 0.5]));
    expect(dmg.diceRolls).toHaveLength(6); // 2d8 + 4d6 doubled
    expect(dmg.flatModifier).toBe(4); // flat NOT doubled

    const miss = resolveD20Test({ ctx, kind: 'attack_roll', ability: 'STR', dcOrAc: 1, bonusFlat: 20, rng: seqRng([0.0]) });
    expect(miss.isNaturalOne).toBe(true);
    expect(miss.succeeded).toBe(false);
  });

  it('supports Heroic Inspiration max 1 with ally transfer and Reliable Talent floor 10', () => {
    const ctx = createEmptyEffectContext({ level: 7, heroicInspiration: false });
    expect(grantHeroicInspiration(ctx)).toEqual({ granted: true, canTransferToAlly: false });
    expect(grantHeroicInspiration(ctx)).toEqual({ granted: false, canTransferToAlly: true });

    const bus = new EffectBus().register(CORE_RULE_EFFECTS.reliable_talent);
    const res = resolveD20Test({
      ctx,
      bus,
      kind: 'ability_check',
      ability: 'DEX',
      proficiencyMode: 'proficient',
      rng: seqRng([0.1]), // raw 3 -> floored to 10
    });
    expect(res.rawChosen).toBe(10);
  });

  it('executes Haste lethargy, Blink 4-6, Bestow Curse, Befuddlement, Overchannel and Exhaustion', () => {
    const bus = new EffectBus().registerMany([
      CORE_RULE_EFFECTS.haste_lethargy,
      CORE_RULE_EFFECTS.blink_ethereal,
      CORE_RULE_EFFECTS.bestow_curse_dodge,
      CORE_RULE_EFFECTS.befuddlement_lock,
      CORE_RULE_EFFECTS.overchannel_necrotic,
    ]);
    const ctx = createEmptyEffectContext({
      level: 14,
      exhaustionLevel: 2,
      flags: { bestowCurseDc: 18 },
    });
    const turnStart: SrdTurnState = { skipMove: false, skipAction: false, skipBonusAction: false, skipReaction: false, logs: [] };
    bus.emit('onTurnStart', { ctx, turn: turnStart, rng: seqRng([0.1]) });
    expect(turnStart.skipMove).toBe(true);
    expect(turnStart.skipAction).toBe(true);
    expect(turnStart.forcedAction).toBe('dodge');
    expect(turnStart.blockSpells).toBe(true);
    expect(turnStart.blockMagicAction).toBe(true);

    const turnEnd: SrdTurnState = { skipMove: false, skipAction: false, skipBonusAction: false, skipReaction: false, logs: [] };
    bus.emit('onTurnEnd', { ctx, turn: turnEnd, rng: seqRng([0.8]) }); // d6 = 5 -> Ethereal
    expect(ctx.flags.inEtherealPlane).toBe(true);

    // Exhaustion -4 on D20 Tests
    const ex = resolveD20Test({ ctx, kind: 'ability_check', ability: 'STR', rng: seqRng([0.5]) });
    expect(ex.exhaustionPenalty).toBe(-4);

    // Overchannel 1st use free, 2nd use deals necrotic ignoring resist/immunity
    const ocBus = new EffectBus().register(CORE_RULE_EFFECTS.overchannel_necrotic);
    const ocCtx = createEmptyEffectContext({ level: 14 });
    const c1 = ocBus.emit('onSpellCast', {
      ctx: ocCtx, spellId: 'fireball', spellLevel: 3, usedSpellSlot: true,
      isBonusAction: false, isQuickened: false, useOverchannel: true, blocked: false, logs: [],
    });
    expect(c1.selfDamage).toBeUndefined();
    const c2 = ocBus.emit('onSpellCast', {
      ctx: ocCtx, spellId: 'fireball', spellLevel: 3, usedSpellSlot: true,
      isBonusAction: false, isQuickened: false, useOverchannel: true, blocked: false, logs: [],
    });
    expect(c2.selfDamage?.type).toBe('Necrotic');
    expect(c2.selfDamage?.ignoreResistImmunity).toBe(true);
    expect(c2.selfDamage?.amount).toBeGreaterThanOrEqual(6);
  });
});

describe('SRD 5.2 Damage Pipeline, Concentration, 0 HP & Actions', () => {
  it('applies Adjustment -> Resistance -> Vulnerability -> Immunity -> Temp HP order', () => {
    const bus = new EffectBus().register(CORE_RULE_EFFECTS.uncanny_dodge);
    const ctx = createEmptyEffectContext({ hp: 20, maxHp: 20, tempHp: 5, flags: { useUncannyDodge: true } });
    // 25 raw -> Uncanny Dodge 12 -> Resistance 6 -> Temp HP absorbs 5 -> 1 HP damage
    const res = applyDamagePipeline({
      ctx,
      bus,
      source: 'Greatsword',
      amount: 25,
      damageType: 'Slashing',
      resistances: ['Slashing'],
    });
    expect(res.afterAdjustments).toBe(12);
    expect(res.afterMultiplier).toBe(6);
    expect(res.absorbedByTempHp).toBe(5);
    expect(res.hpDamage).toBe(1);
    expect(res.newHp).toBe(19);
    expect(res.newTempHp).toBe(0);
    expect(applyTemporaryHp(5, 8)).toBe(8);
    expect(applyTemporaryHp(5, 3, 'keep_higher')).toBe(5);
  });

  it('handles Concentration, Death Ward, Instant Death, Knockout, Death Saves, Actions & Rests', () => {
    const bus = new EffectBus().registerMany([
      CORE_RULE_EFFECTS.death_ward,
      CORE_RULE_EFFECTS.relentless_hunter,
      CORE_RULE_EFFECTS.elven_trance,
      CORE_RULE_EFFECTS.ranger_tireless,
    ]);
    const ctx = createEmptyEffectContext({ hp: 5, maxHp: 20, concentratingSpellId: 'hunters_mark', exhaustionLevel: 2 });
    expect(resolveConcentrationCheck(ctx, 30, bus).maintained).toBe(true); // Relentless Hunter

    const prevented = applyDamagePipeline({ ctx, bus, source: 'Bolt', amount: 12, damageType: 'Piercing' });
    expect(prevented.newHp).toBe(1);
    expect(prevented.droppedToZero).toBe(false);

    const instant = applyDamagePipeline({ ctx, source: 'Dragon', amount: 50, damageType: 'Fire' });
    expect(instant.instantDeath).toBe(true);

    expect(resolveDeathSave({ successes: 0, failures: 0, stable: false, dead: false }, 20).regainedHp).toBe(1);
    expect(resolveDeathSave({ successes: 0, failures: 0, stable: false, dead: false }, 1).failures).toBe(2);

    expect(SRD_52_ACTIONS).toHaveLength(12);
    expect(getCoverBonus('half').acBonus).toBe(2);
    expect(getCoverBonus('three_quarters').acBonus).toBe(5);
    expect(getCoverBonus('total').targetable).toBe(false);
    expect(evaluateAttackEnvironment({ attackerUnseen: true, targetUnseen: false, isRanged: true, within5ftOfHostile: false, isLongRange: false, isUnderwater: false }).advantageSources).toHaveLength(1);

    ctx.spellSlotCastThisTurn = true;
    expect(canCastSpellWithSlot(ctx, true).allowed).toBe(false);
    expect(canCastSpellWithSlot(ctx, false).allowed).toBe(true);

    expect(resolveShortRest(ctx, bus).exhaustionReduced).toBe(1);
    const lr = resolveLongRest(ctx, bus);
    expect(lr.requiredHours).toBe(4); // Elven Trance
    expect(ctx.exhaustionLevel).toBe(0);
  });
});
