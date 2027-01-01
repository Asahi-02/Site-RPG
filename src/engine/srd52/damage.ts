/**
 * SRD 5.2 Damage Pipeline, Temporary HP, Concentration Checks,
 * Dropping to 0 HP & Death Saving Throws (pp. 16-18).
 */

import type { SrdDamageType, SrdEffectContext } from '../../data/srd52/types';
import { EffectBus } from './effectBus';
import { abilityMod, rollSingleDie } from './math';

export interface DamageInput {
  ctx: SrdEffectContext;
  bus?: EffectBus;
  source: string;
  amount: number;
  damageType: SrdDamageType;
  isSpell?: boolean;
  isMeleeNonLethal?: boolean;
  isCritical?: boolean;
  resistances?: SrdDamageType[];
  vulnerabilities?: SrdDamageType[];
  immunities?: SrdDamageType[];
  ignoreResistance?: boolean;
  ignoreImmunity?: boolean;
}

export interface DamageResult {
  rawDamage: number;
  afterAdjustments: number;
  afterMultiplier: number;
  multiplierLabel: 'immunity' | 'resistance' | 'vulnerability' | 'normal';
  absorbedByTempHp: number;
  hpDamage: number;
  newHp: number;
  newTempHp: number;
  concentrationCheckDc: number | null;
  droppedToZero: boolean;
  preventedToHp: number | null;
  instantDeath: boolean;
  knockedOutUnconscious: boolean;
  logs: string[];
}

/**
 * Exact SRD 5.2 damage order (p. 17):
 *   1) Adjustments / reductions (Uncanny Dodge, Deflect Attacks, Stone's Endurance, etc.)
 *   2) Resistance (floor(d / 2), non-stacking)
 *   3) Vulnerability (d * 2, non-stacking)
 *   4) Immunity (0 damage)
 * Then Temporary HP absorbs damage before regular HP.
 */
export function applyDamagePipeline(input: DamageInput): DamageResult {
  const logs: string[] = [];
  const raw = Math.max(0, Math.floor(input.amount));
  const adjustment = {
    flatDelta: 0,
    ignoreResistance: input.ignoreResistance ?? false,
    ignoreImmunity: input.ignoreImmunity ?? false,
  };

  const resSet = new Set(input.resistances ?? []);
  const vulnSet = new Set(input.vulnerabilities ?? []);
  const immSet = new Set(input.immunities ?? []);

  if (input.bus) {
    const hooked = input.bus.emit('onDamagePipeline', {
      ctx: input.ctx,
      source: input.source,
      damageType: input.damageType,
      rawDamage: raw,
      isSpell: input.isSpell ?? false,
      adjustment,
      logs: [],
    });
    if (hooked.adjustment.addResistance) resSet.add(hooked.adjustment.addResistance);
    if (hooked.adjustment.addVulnerability) vulnSet.add(hooked.adjustment.addVulnerability);
    if (hooked.adjustment.addImmunity) immSet.add(hooked.adjustment.addImmunity);
    logs.push(...hooked.logs);
  }

  const afterAdjustments = Math.max(0, raw + (adjustment.flatDelta ?? 0));
  let afterMultiplier = afterAdjustments;
  let multiplierLabel: DamageResult['multiplierLabel'] = 'normal';

  if (immSet.has(input.damageType) && !adjustment.ignoreImmunity) {
    afterMultiplier = 0;
    multiplierLabel = 'immunity';
    logs.push(`Imunidade a ${input.damageType}: dano reduzido a 0.`);
  } else {
    const hasRes = resSet.has(input.damageType) && !adjustment.ignoreResistance;
    const hasVuln = vulnSet.has(input.damageType);
    if (hasRes) {
      afterMultiplier = Math.floor(afterMultiplier / 2);
      multiplierLabel = 'resistance';
      logs.push(`Resistência a ${input.damageType}: ÷2 (arredondado para baixo) = ${afterMultiplier}.`);
    }
    if (hasVuln) {
      afterMultiplier = afterMultiplier * 2;
      multiplierLabel = 'vulnerability';
      logs.push(`Vulnerabilidade a ${input.damageType}: ×2 = ${afterMultiplier}.`);
    }
  }

  // Temporary HP absorbs first
  const absorbedByTempHp = Math.min(input.ctx.tempHp, afterMultiplier);
  const newTempHp = input.ctx.tempHp - absorbedByTempHp;
  const remaining = afterMultiplier - absorbedByTempHp;

  const hpBefore = input.ctx.hp;
  let newHp = Math.max(0, hpBefore - remaining);
  const excessDamage = Math.max(0, remaining - hpBefore);

  let droppedToZero = false;
  let preventedToHp: number | null = null;
  let instantDeath = false;
  let knockedOutUnconscious = false;

  if (remaining > 0 && newHp === 0 && (hpBefore > 0 || input.ctx.maxHp === 0)) {
    droppedToZero = true;
    // Instant death if remaining damage >= max HP or max HP == 0
    if (input.ctx.maxHp === 0 || excessDamage >= input.ctx.maxHp) {
      instantDeath = true;
    }

    const dropPayload = {
      ctx: input.ctx,
      damageDealt: remaining,
      excessDamage,
      isMeleeNonLethal: input.isMeleeNonLethal ?? false,
      preventedToHp: null as number | null,
      instantDeath,
      stable: false,
      logs: [] as string[],
    };

    if (input.bus) {
      input.bus.emit('onDropToZeroHP', dropPayload);
    }

    instantDeath = dropPayload.instantDeath;
    preventedToHp = dropPayload.preventedToHp;
    logs.push(...dropPayload.logs);

    if (preventedToHp !== null) {
      newHp = preventedToHp;
      droppedToZero = false;
    } else if (input.isMeleeNonLethal && !instantDeath) {
      newHp = 1;
      droppedToZero = false;
      knockedOutUnconscious = true;
      if (!input.ctx.conditions.includes('unconscious')) {
        input.ctx.conditions.push('unconscious');
      }
      logs.push('Nocaute corpo a corpo: alvo permanece em 1 PV com a condição Unconscious.');
    } else if (instantDeath) {
      logs.push('Morte Instantânea: dano excedente igual ou superior aos PV máximos.');
    }
  }

  input.ctx.tempHp = newTempHp;
  input.ctx.hp = newHp;

  // Concentration DC check if concentrating and took damage (max 30 per SRD 5.2 p. 105/180)
  let concentrationCheckDc: number | null = null;
  if (input.ctx.concentratingSpellId && afterMultiplier > 0 && newHp > 0) {
    concentrationCheckDc = Math.min(30, Math.max(10, Math.floor(afterMultiplier / 2)));
  } else if (input.ctx.concentratingSpellId && newHp === 0) {
    input.ctx.concentratingSpellId = null;
    logs.push('Concentração quebrada automaticamente ao cair para 0 PV.');
  }

  return {
    rawDamage: raw,
    afterAdjustments,
    afterMultiplier,
    multiplierLabel,
    absorbedByTempHp,
    hpDamage: remaining,
    newHp,
    newTempHp,
    concentrationCheckDc,
    droppedToZero,
    preventedToHp,
    instantDeath,
    knockedOutUnconscious,
    logs,
  };
}

/**
 * SRD 5.2 Temporary Hit Points (p. 18): never stack; choose keep or replace.
 */
export function applyTemporaryHp(
  currentTempHp: number,
  incomingTempHp: number,
  choice: 'keep_higher' | 'replace' | 'keep_current' = 'keep_higher',
): number {
  const cur = Math.max(0, Math.floor(currentTempHp));
  const inc = Math.max(0, Math.floor(incomingTempHp));
  if (choice === 'replace') return inc;
  if (choice === 'keep_current') return cur;
  return Math.max(cur, inc);
}

/**
 * SRD 5.2 Concentration Check (DC = min(30, max(10, floor(damage / 2)))).
 */
export function resolveConcentrationCheck(
  ctx: SrdEffectContext,
  damageTaken: number,
  bus?: EffectBus,
  rng: () => number = Math.random,
): { maintained: boolean; dc: number; roll: number | null; total: number | null; logs: string[] } {
  const spellId = ctx.concentratingSpellId;
  if (!spellId) {
    return { maintained: false, dc: 10, roll: null, total: null, logs: ['Nenhuma concentração ativa.'] };
  }
  const dc = Math.min(30, Math.max(10, Math.floor(Math.max(0, damageTaken) / 2)));
  const payload = {
    ctx,
    spellId,
    damageTaken,
    dc,
    advantageSources: [] as string[],
    cannotBreakFromDamage: false,
    logs: [] as string[],
  };
  if (bus) bus.emit('onConcentrationCheck', payload);
  if (payload.cannotBreakFromDamage) {
    return { maintained: true, dc, roll: null, total: null, logs: payload.logs };
  }
  if (ctx.conditions.includes('incapacitated') || ctx.conditions.includes('unconscious') || ctx.hp <= 0) {
    ctx.concentratingSpellId = null;
    payload.logs.push('Concentração encerrada automaticamente (Incapacitated / 0 PV).');
    return { maintained: false, dc, roll: null, total: null, logs: payload.logs };
  }
  const hasAdv = payload.advantageSources.length > 0;
  const r1 = rollSingleDie(20, rng);
  const r2 = hasAdv ? rollSingleDie(20, rng) : r1;
  const raw = hasAdv ? Math.max(r1, r2) : r1;
  const conMod = abilityMod(ctx.abilities.CON);
  const total = raw + conMod;
  const maintained = total >= dc;
  if (!maintained) {
    ctx.concentratingSpellId = null;
    payload.logs.push(`Falha na Concentração (${raw}+${conMod}=${total} vs CD ${dc}). Magia encerrada.`);
  } else {
    payload.logs.push(`Concentração mantida (${raw}+${conMod}=${total} vs CD ${dc}).`);
  }
  return { maintained, dc, roll: raw, total, logs: payload.logs };
}

/**
 * SRD 5.2 Death Saving Throw (p. 17):
 * - DC 10; 20 = regain 1 HP; 1 = 2 failures
 * - 3 successes = stable; 3 failures = dead
 */
export function resolveDeathSave(
  state: { successes: number; failures: number; stable: boolean; dead: boolean },
  rawRoll: number,
): {
  successes: number;
  failures: number;
  stable: boolean;
  dead: boolean;
  regainedHp: number;
  log: string;
} {
  let { successes, failures, stable, dead } = state;
  if (rawRoll === 20) {
    return {
      successes: 0,
      failures: 0,
      stable: true,
      dead: false,
      regainedHp: 1,
      log: '20 natural no Teste contra a Morte! Você acorda com 1 PV.',
    };
  }
  if (rawRoll === 1) {
    failures = Math.min(3, failures + 2);
  } else if (rawRoll >= 10) {
    successes = Math.min(3, successes + 1);
  } else {
    failures = Math.min(3, failures + 1);
  }
  if (successes >= 3) {
    stable = true;
    return { successes, failures, stable, dead: false, regainedHp: 0, log: '3 sucessos: herói estabilizado!' };
  }
  if (failures >= 3) {
    dead = true;
    return { successes, failures, stable: false, dead, regainedHp: 0, log: '3 falhas: o herói tombou.' };
  }
  return {
    successes,
    failures,
    stable,
    dead,
    regainedHp: 0,
    log: rawRoll === 1 ? '1 natural: +2 falhas contra a morte!' : rawRoll >= 10 ? 'Sucesso contra a morte.' : 'Falha contra a morte.',
  };
}
