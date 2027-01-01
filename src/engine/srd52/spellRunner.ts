/**
 * Executable SRD 5.2 Spell Runner (pp. 104-175):
 * - Enforces 1 spell with Spell Slot per turn, Rituals, Material Cost, Quickened Spell, Befuddlement
 * - Cantrip scaling (levels 5, 11, 17) & Upcasting
 * - AoE grid geometry (Cone, Cube, Cylinder, Emanation, Line, Sphere)
 * - Combining Spell Effects (strongest effect wins, no stacking identical spells)
 * - Executable EffectBus wiring for Haste, Blink, Bestow Curse, Befuddlement, Bless, Bane, Guidance, Death Ward
 */

import type { ActiveSpellInstance, SrdSpellEntry } from '../../data/srd52/spells';
import type { SrdAoeShape, SrdEffectContext } from '../../data/srd52/types';
import { canCastSpellWithSlot } from './actions';
import { CORE_RULE_EFFECTS, EffectBus } from './effectBus';

export const SPELL_HOOK_MAP: Record<string, string> = {
  bless: 'bless',
  bane: 'bane',
  guidance: 'guidance',
  blink: 'blink_ethereal',
  bestow_curse: 'bestow_curse_dodge',
  befuddlement: 'befuddlement_lock',
  death_ward: 'death_ward',
  aura_of_life: 'aura_of_life',
};

/** Cantrip damage die multiplier by total character level (SRD 5.2 p. 25/105). */
export function getCantripDiceMultiplier(totalCharacterLevel: number): 1 | 2 | 3 | 4 {
  if (totalCharacterLevel >= 17) return 4;
  if (totalCharacterLevel >= 11) return 3;
  if (totalCharacterLevel >= 5) return 2;
  return 1;
}

/** Scale a cantrip damage dice string (e.g., "1d10" at lv 11 -> "3d10"). */
export function scaleCantripDamage(baseDice: string, totalCharacterLevel: number): string {
  const m = baseDice.replace(/\s+/g, '').match(/^(\d+)d(\d+)$/i);
  if (!m) return baseDice;
  const mult = getCantripDiceMultiplier(totalCharacterLevel);
  return `${Number(m[1]) * mult}d${m[2]}`;
}

export interface CastSpellResult {
  allowed: boolean;
  reason?: string;
  slotExpended: boolean;
  effectiveLevel: number;
  concentrating: boolean;
  registeredEffectId?: string;
  selfDamage?: { amount: number; type: string; ignoreResistImmunity: boolean };
  logs: string[];
}

export function castSpell(params: {
  ctx: SrdEffectContext;
  bus: EffectBus;
  spell: SrdSpellEntry;
  slotLevel?: number;
  asRitual?: boolean;
  isQuickened?: boolean;
  useOverchannel?: boolean;
  availableGoldGp?: number;
  hasExpensiveComponent?: boolean;
}): CastSpellResult {
  const { ctx, bus, spell } = params;
  const logs: string[] = [];
  const isCantrip = spell.level === 0;
  const asRitual = Boolean(params.asRitual && spell.ritual);
  const usedSpellSlot = !isCantrip && !asRitual;
  const effectiveLevel = isCantrip ? 0 : Math.max(spell.level, params.slotLevel ?? spell.level);

  // Armor training block (set by equipment check in flags.cannotCastInArmor)
  if (ctx.flags.cannotCastInArmor) {
    return {
      allowed: false,
      reason: 'Você está vestindo armadura sem treinamento (Armor Training): impossível conjurar magias.',
      slotExpended: false,
      effectiveLevel,
      concentrating: false,
      logs: [],
    };
  }

  // Costly material component check
  if (spell.components.materialCostGp && spell.components.materialCostGp > 0 && !params.hasExpensiveComponent) {
    if ((params.availableGoldGp ?? Infinity) < spell.components.materialCostGp) {
      return {
        allowed: false,
        reason: `Componente material exigido: ${spell.components.materialCostGp} PO (${spell.components.material}).`,
        slotExpended: false,
        effectiveLevel,
        concentrating: false,
        logs: [],
      };
    }
  }

  // Core 1-slot-per-turn & condition gate
  const isBonusAction = spell.castingTime.toLowerCase().includes('bonus action') || Boolean(params.isQuickened);
  const slotGate = canCastSpellWithSlot(ctx, usedSpellSlot, isBonusAction, params.isQuickened);
  if (!slotGate.allowed) {
    return { allowed: false, reason: slotGate.reason, slotExpended: false, effectiveLevel, concentrating: false, logs: [] };
  }

  // Emit onSpellCast (checks Befuddlement, Overchannel, etc.)
  const castPayload = bus.emit('onSpellCast', {
    ctx,
    spellId: spell.id,
    spellLevel: effectiveLevel,
    usedSpellSlot,
    isBonusAction,
    isQuickened: Boolean(params.isQuickened),
    useOverchannel: params.useOverchannel,
    blocked: false,
    logs: [],
  });
  logs.push(...castPayload.logs);

  if (castPayload.blocked) {
    return {
      allowed: false,
      reason: castPayload.blockReason ?? 'Conjuração bloqueada por efeito ativo.',
      slotExpended: false,
      effectiveLevel,
      concentrating: false,
      logs,
    };
  }

  if (usedSpellSlot) {
    ctx.spellSlotCastThisTurn = true;
  }

  // Concentration replaces previous concentrated spell
  if (spell.concentration) {
    if (ctx.concentratingSpellId && ctx.concentratingSpellId !== spell.id) {
      endSpell(ctx, bus, ctx.concentratingSpellId);
      logs.push(`Concentração anterior encerrada para manter ${spell.nameEn}.`);
    }
    ctx.concentratingSpellId = spell.id;
  }

  // Register executable hook if applicable
  let registeredEffectId: string | undefined;
  const mappedFx = SPELL_HOOK_MAP[spell.id];
  if (mappedFx && CORE_RULE_EFFECTS[mappedFx]) {
    bus.register(CORE_RULE_EFFECTS[mappedFx]);
    registeredEffectId = mappedFx;
    logs.push(`Efeito executável registrado no EffectBus: ${mappedFx}.`);
  }

  if (spell.id === 'haste') {
    ctx.flags.hasteActive = true;
    logs.push('Velocidade ativa (+2 CA, dobra Speed, Vantagem em saves de DES, +1 ação limitada).');
  }
  if (spell.id === 'shield') {
    ctx.flags.shieldSpellAcBonus = 5;
    logs.push('Escudo Arcano: +5 CA até o início do próximo turno e imune a Mísseis Mágicos.');
  }

  return {
    allowed: true,
    slotExpended: usedSpellSlot,
    effectiveLevel,
    concentrating: spell.concentration,
    registeredEffectId,
    selfDamage: castPayload.selfDamage,
    logs,
  };
}

/** Ends an active spell and fires termination hooks (e.g., Haste lethargy!). */
export function endSpell(ctx: SrdEffectContext, bus: EffectBus, spellId: string): string[] {
  const logs: string[] = [];
  if (ctx.concentratingSpellId === spellId) {
    ctx.concentratingSpellId = null;
  }
  const mappedFx = SPELL_HOOK_MAP[spellId];
  if (mappedFx) {
    bus.unregister(mappedFx);
  }
  const endPayload = bus.emit('onSpellEnd', {
    ctx,
    spellId,
    applyEffectIds: [],
    logs: [],
  });
  logs.push(...endPayload.logs);

  if (spellId === 'haste' && ctx.flags.hasteActive) {
    delete ctx.flags.hasteActive;
    bus.register(CORE_RULE_EFFECTS.haste_lethargy);
    logs.push('Velocidade terminou: Letargia aplicada (sem movimento nem ações até após o próximo turno).');
  }
  for (const eid of endPayload.applyEffectIds) {
    if (CORE_RULE_EFFECTS[eid]) bus.register(CORE_RULE_EFFECTS[eid]);
  }
  return logs;
}

/**
 * SRD 5.2 p. 106 — Combining Spell Effects:
 * Multiple castings of the same spell do NOT stack; the most potent effect applies.
 */
export function resolveCombinedSpellEffects(instances: ActiveSpellInstance[]): ActiveSpellInstance[] {
  const bestBySpell = new Map<string, ActiveSpellInstance>();
  for (const inst of instances) {
    const prev = bestBySpell.get(inst.spellId);
    if (!prev || inst.potency > prev.potency || (inst.potency === prev.potency && (inst.remainingTurns ?? 999) > (prev.remainingTurns ?? 999))) {
      bestBySpell.set(inst.spellId, inst);
    }
  }
  return [...bestBySpell.values()];
}

/** Compute affected 5ft grid cells for SRD 5.2 AoE shapes (Cone, Cube, Cylinder, Emanation, Line, Sphere). */
export function getAoeCells(params: {
  shape: SrdAoeShape;
  sizeFt: number;
  origin: { x: number; y: number };
  direction?: { dx: number; dy: number };
  gridWidth?: number;
  gridHeight?: number;
}): Array<{ x: number; y: number }> {
  const sizeCells = Math.max(1, Math.round(params.sizeFt / 5));
  const w = params.gridWidth ?? 20;
  const h = params.gridHeight ?? 20;
  const dir = params.direction ?? { dx: 1, dy: 0 };
  const dLen = Math.hypot(dir.dx, dir.dy) || 1;
  const nx = dir.dx / dLen;
  const ny = dir.dy / dLen;
  const out: Array<{ x: number; y: number }> = [];

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const vx = x - params.origin.x;
      const vy = y - params.origin.y;
      const dist = Math.hypot(vx, vy);

      if (params.shape === 'Sphere' || params.shape === 'Cylinder' || params.shape === 'Emanation') {
        if (dist <= sizeCells) out.push({ x, y });
      } else if (params.shape === 'Cube') {
        if (vx >= 0 && vx < sizeCells && vy >= 0 && vy < sizeCells) out.push({ x, y });
      } else if (params.shape === 'Line') {
        const proj = vx * nx + vy * ny;
        const perp = Math.abs(vx * -ny + vy * nx);
        if (proj >= 0 && proj <= sizeCells && perp <= 0.5) out.push({ x, y });
      } else if (params.shape === 'Cone') {
        if (dist > 0 && dist <= sizeCells) {
          const dot = (vx / dist) * nx + (vy / dist) * ny;
          if (dot >= Math.cos(Math.PI / 6)) out.push({ x, y });
        }
      }
    }
  }
  return out;
}
