/**
 * SRD 5.2 Bestiary Engine:
 * - Druid Wild Shape filter (Max CR & Fly Speed unlocked at level 8+, Beasts only)
 * - Find Familiar & Pact of the Chain allowed forms
 * - Converters to TacticalToken and ActiveEnemy for Crônicas D20 combat
 */

import { SRD_MONSTERS, type SrdMonsterEntry } from '../../data/srd52/monsters';
import type { TacticalToken } from '../../types/expansion';
import type { DieType, Enemy } from '../../types/rpg';
import { parseCrValue } from './math';

export const STANDARD_FAMILIAR_IDS = [
  'bat',
  'cat',
  'frog',
  'hawk',
  'lizard',
  'octopus',
  'owl',
  'rat',
  'raven',
  'spider',
  'weasel',
] as const;

export const PACT_OF_CHAIN_EXTRA_FAMILIAR_IDS = [
  'imp',
  'pseudodragon',
  'quasit',
  'skeleton',
  'sphinx_of_wonder',
  'sprite',
  'venomous_snake',
] as const;

/** Druid Wild Shape rules (SRD 5.2 p. 42): Beasts only, CR max 1/4 (lv2), 1/2 (lv4), 1 (lv8+), Fly at lv 8+. */
export function getWildShapeForms(druidLevel: number): SrdMonsterEntry[] {
  if (druidLevel < 2) return [];
  const maxCr = druidLevel >= 8 ? 1 : druidLevel >= 4 ? 0.5 : 0.25;
  const allowFly = druidLevel >= 8;
  return SRD_MONSTERS.filter((m) => {
    if (!m.type.toLowerCase().includes('beast')) return false;
    if (parseCrValue(m.cr) > maxCr) return false;
    if (!allowFly && /\bfly\b/i.test(m.speed)) return false;
    return true;
  });
}

export function getFindFamiliarForms(includePactOfChain = false): SrdMonsterEntry[] {
  const allowed = new Set<string>([
    ...STANDARD_FAMILIAR_IDS,
    ...(includePactOfChain ? PACT_OF_CHAIN_EXTRA_FAMILIAR_IDS : []),
  ]);
  return SRD_MONSTERS.filter((m) => allowed.has(m.id));
}

function inferPrimaryDie(actionsText: string | null): DieType {
  if (!actionsText) return 'd6';
  const m = actionsText.match(/\d+(d4|d6|d8|d10|d12)\b/i);
  return (m?.[1].toLowerCase() as DieType | undefined) ?? 'd6';
}

function inferAttackBonus(actionsText: string | null, pb: number): number {
  const m = actionsText?.match(/Attack Roll:\s*\+(\d+)/i);
  return m ? Number(m[1]) : pb + 2;
}

export function srdMonsterToActiveEnemy(monster: SrdMonsterEntry): Enemy {
  const damageDice = inferPrimaryDie(monster.actions);
  const atkBonus = inferAttackBonus(monster.actions, monster.pb);
  const crNum = parseCrValue(monster.cr);
  return {
    id: `srd_${monster.id}_${Date.now()}`,
    name: monster.nameEn,
    hp: monster.hp,
    maxHp: monster.hp,
    ac: monster.ac,
    intent: monster.actions ? monster.actions.slice(0, 80) : 'Ataca o herói',
    damageDice,
    atkBonus,
    xpReward: Math.max(10, monster.xp),
    goldReward: Math.max(2, Math.round(crNum * 15)),
  };
}

export function srdMonsterToTacticalToken(
  monster: SrdMonsterEntry,
  pos: { x: number; y: number },
  team: 'enemy' | 'ally' = 'enemy',
): TacticalToken {
  const speedFt = Number(monster.speed.match(/(\d+)\s*ft/i)?.[1] ?? 30);
  const moveCells = Math.max(2, Math.round(speedFt / 5));
  return {
    id: `srd_tok_${monster.id}_${pos.x}_${pos.y}`,
    name: monster.nameEn,
    team,
    role: parseCrValue(monster.cr) >= 5 ? 'boss' : 'brute',
    x: pos.x,
    y: pos.y,
    hp: monster.hp,
    maxHp: monster.hp,
    tempHp: 0,
    ac: monster.ac,
    atkBonus: inferAttackBonus(monster.actions, monster.pb),
    damageDice: inferPrimaryDie(monster.actions),
    element: 'fisico',
    moveRange: moveCells,
    moveLeft: moveCells,
    attackRange: 1,
    hasActed: false,
    initiative: monster.initiative,
    intent: monster.actions ? monster.actions.split('.')[0] : 'Ataque básico',
    resistances: [],
    weaknesses: [],
    prone: false,
    overwatch: false,
    moraleBroken: false,
    statuses: [],
    isBoss: parseCrValue(monster.cr) >= 5,
  };
}
