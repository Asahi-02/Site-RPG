/**
 * Executable Class & Subclass Hook Wiring into EffectBus (SRD 5.2 pp. 28-82).
 */

import type { SrdClassId } from '../../data/srd52/progression';
import type { RuleEffect } from '../../data/srd52/types';
import { CORE_RULE_EFFECTS, EffectBus } from './effectBus';

export function buildClassEffects(
  classLevels: Partial<Record<SrdClassId, number>>,
  subclassIds: string[] = [],
): RuleEffect[] {
  const effects: RuleEffect[] = [];
  const hasSub = (id: string) => subclassIds.includes(id);

  // Barbarian
  const barb = classLevels.barbarian ?? 0;
  if (barb >= 18) effects.push(CORE_RULE_EFFECTS.indomitable_might);

  // Fighter (Champion)
  const fig = classLevels.fighter ?? 0;
  if (fig >= 18 && hasSub('champion')) effects.push(CORE_RULE_EFFECTS.heroic_rally);

  // Monk
  const monk = classLevels.monk ?? 0;
  if (monk >= 10) effects.push(CORE_RULE_EFFECTS.self_restoration);

  // Ranger
  const ran = classLevels.ranger ?? 0;
  if (ran >= 10) effects.push(CORE_RULE_EFFECTS.ranger_tireless);
  if (ran >= 13) effects.push(CORE_RULE_EFFECTS.relentless_hunter);

  // Rogue
  const rog = classLevels.rogue ?? 0;
  if (rog >= 5) effects.push(CORE_RULE_EFFECTS.uncanny_dodge);
  if (rog >= 7) effects.push(CORE_RULE_EFFECTS.reliable_talent);
  if (rog >= 17 && hasSub('thief')) effects.push(CORE_RULE_EFFECTS.thiefs_reflexes);
  if (rog >= 20) effects.push(CORE_RULE_EFFECTS.stroke_of_luck);

  // Wizard (Evoker)
  const wiz = classLevels.wizard ?? 0;
  if (wiz >= 14 && hasSub('evoker')) effects.push(CORE_RULE_EFFECTS.overchannel_necrotic);

  return effects;
}

export function registerClassEffectsOnBus(
  bus: EffectBus,
  classLevels: Partial<Record<SrdClassId, number>>,
  subclassIds: string[] = [],
): EffectBus {
  return bus.registerMany(buildClassEffects(classLevels, subclassIds));
}

/** Champion Critical Hit threshold (19-20 at lv 3, 18-20 at lv 15). */
export function getCriticalHitThreshold(
  classLevels: Partial<Record<SrdClassId, number>>,
  subclassIds: string[] = [],
): number {
  const fig = classLevels.fighter ?? 0;
  if (fig >= 15 && subclassIds.includes('champion')) return 18;
  if (fig >= 3 && subclassIds.includes('champion')) return 19;
  return 20;
}

/** Rogue Sneak Attack dice formula by Rogue level. */
export function getSneakAttackDice(rogueLevel: number): string | null {
  if (rogueLevel <= 0) return null;
  return `${Math.ceil(rogueLevel / 2)}d6`;
}

/** Wizard Arcane Recovery: max combined spell slot levels recovered = ceil(wizardLevel / 2). */
export function getArcaneRecoveryMaxLevels(wizardLevel: number): number {
  if (wizardLevel <= 0) return 0;
  return Math.ceil(wizardLevel / 2);
}

/** Rogue Thief Use Magic Device (lv 13+): max Attunement slots increases from 3 to 4. */
export function getMaxAttunementSlots(
  classLevels: Partial<Record<SrdClassId, number>>,
  subclassIds: string[] = [],
): number {
  if ((classLevels.rogue ?? 0) >= 13 && subclassIds.includes('thief')) {
    return 4;
  }
  return 3;
}
