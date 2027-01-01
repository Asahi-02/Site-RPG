/**
 * Official SRD 5.2 Action Economy, Cover, Combat Modifiers & Rests (pp. 9-18).
 */

import type {
  SrdActionId,
  SrdCoverLevel,
  SrdEffectContext,
} from '../../data/srd52/types';
import { EffectBus } from './effectBus';

export interface SrdActionDef {
  id: SrdActionId;
  nameEn: string;
  namePt: string;
  summaryPt: string;
}

export const SRD_52_ACTIONS: readonly SrdActionDef[] = [
  { id: 'attack', nameEn: 'Attack', namePt: 'Atacar', summaryPt: 'Realiza um ataque com arma ou Golpe Desarmado.' },
  { id: 'dash', nameEn: 'Dash', namePt: 'Disparada', summaryPt: 'Ganha deslocamento extra igual à sua Speed neste turno.' },
  { id: 'disengage', nameEn: 'Disengage', namePt: 'Desengajar', summaryPt: 'Seu movimento não provoca Ataques de Oportunidade neste turno.' },
  { id: 'dodge', nameEn: 'Dodge', namePt: 'Esquivar', summaryPt: 'Ataques contra você têm Desvantagem e saves de DES têm Vantagem.' },
  { id: 'help', nameEn: 'Help', namePt: 'Ajudar', summaryPt: 'Concede Vantagem no próximo teste ou ataque de um aliado.' },
  { id: 'hide', nameEn: 'Hide', namePt: 'Esconder', summaryPt: 'Teste de DES (Furtividade) CD 15 para obter a condição Invisible.' },
  { id: 'influence', nameEn: 'Influence', namePt: 'Influenciar', summaryPt: 'Convence ou altera a atitude de uma criatura (CAR/SAB).' },
  { id: 'magic', nameEn: 'Magic', namePt: 'Magia', summaryPt: 'Conjura uma magia, usa item mágico ou recurso mágico.' },
  { id: 'ready', nameEn: 'Ready', namePt: 'Preparar', summaryPt: 'Prepara uma ação para disparar via Reação quando um gatilho ocorrer.' },
  { id: 'search', nameEn: 'Search', namePt: 'Procurar', summaryPt: 'Teste de SAB (Intuição/Medicina/Percepção/Sobrevivência).' },
  { id: 'study', nameEn: 'Study', namePt: 'Estudar', summaryPt: 'Teste de INT (Arcanismo/História/Investigação/Natureza/Religião).' },
  { id: 'utilize', nameEn: 'Utilize', namePt: 'Utilizar', summaryPt: 'Usa um objeto, porta, armadilha ou ferramenta.' },
] as const;

export function getCoverBonus(cover: SrdCoverLevel): { acBonus: number; dexSaveBonus: number; targetable: boolean } {
  switch (cover) {
    case 'half':
      return { acBonus: 2, dexSaveBonus: 2, targetable: true };
    case 'three_quarters':
      return { acBonus: 5, dexSaveBonus: 5, targetable: true };
    case 'total':
      return { acBonus: 0, dexSaveBonus: 0, targetable: false };
    case 'none':
      return { acBonus: 0, dexSaveBonus: 0, targetable: true };
  }
}

export interface CombatAttackModifiersInput {
  attackerUnseen: boolean;
  targetUnseen: boolean;
  isRanged: boolean;
  within5ftOfHostile: boolean;
  isLongRange: boolean;
  isUnderwater: boolean;
  attackerHasSwimSpeed?: boolean;
  weaponTag?: 'piercing' | 'slashing' | 'bludgeoning' | 'thrown' | 'crossbow' | 'net';
}

export function evaluateAttackEnvironment(input: CombatAttackModifiersInput): {
  advantageSources: string[];
  disadvantageSources: string[];
  autoMiss: boolean;
} {
  const advantageSources: string[] = [];
  const disadvantageSources: string[] = [];
  let autoMiss = false;

  if (input.attackerUnseen) advantageSources.push('Atacante Não Visto (Unseen Attacker)');
  if (input.targetUnseen) disadvantageSources.push('Alvo Não Visto');
  if (input.isRanged && input.within5ftOfHostile) {
    disadvantageSources.push('Ataque à distância a 1,5m de inimigo');
  }
  if (input.isRanged && input.isLongRange) {
    disadvantageSources.push('Alcance Longo');
  }
  if (input.isUnderwater) {
    if (input.isRanged) {
      if (input.isLongRange) {
        autoMiss = true;
      } else if (
        input.weaponTag !== 'crossbow' &&
        input.weaponTag !== 'net' &&
        input.weaponTag !== 'thrown'
      ) {
        disadvantageSources.push('Combate subaquático à distância');
      }
    } else if (!input.attackerHasSwimSpeed && input.weaponTag !== 'piercing') {
      disadvantageSources.push('Combate subaquático corpo a corpo (não perfurante)');
    }
  }

  return { advantageSources, disadvantageSources, autoMiss };
}

/**
 * SRD 5.2 p. 106: One Spell with a Spell Slot per Turn.
 * (Free/cantrip/item spells without a slot are still allowed!)
 */
export function canCastSpellWithSlot(
  ctx: SrdEffectContext,
  usesSpellSlot: boolean,
  isBonusAction = false,
  isQuickened = false,
): { allowed: boolean; reason?: string } {
  if (ctx.conditions.includes('incapacitated') || ctx.conditions.includes('stunned') || ctx.conditions.includes('paralyzed') || ctx.conditions.includes('unconscious')) {
    return { allowed: false, reason: 'Incapacitado: não pode conjurar magias.' };
  }
  if (usesSpellSlot && ctx.spellSlotCastThisTurn) {
    return {
      allowed: false,
      reason: 'Regra SRD 5.2: apenas 1 magia com Espaço de Magia (Spell Slot) por turno.',
    };
  }
  if (isQuickened && usesSpellSlot && ctx.spellSlotCastThisTurn) {
    return {
      allowed: false,
      reason: 'Magia Acelerada (Quickened Spell): não é permitido conjurar outra magia com slot no mesmo turno.',
    };
  }
  if (isBonusAction && usesSpellSlot && ctx.spellSlotCastThisTurn) {
    return {
      allowed: false,
      reason: 'Já conjurou uma magia com Espaço de Magia neste turno.',
    };
  }
  return { allowed: true };
}

export function resolveShortRest(ctx: SrdEffectContext, bus?: EffectBus) {
  const payload = {
    ctx,
    exhaustionReduced: 0,
    restoredFeatures: [] as string[],
    logs: [] as string[],
  };
  if (bus) bus.emit('onShortRest', payload);
  if (payload.exhaustionReduced > 0) {
    ctx.exhaustionLevel = Math.max(0, ctx.exhaustionLevel - payload.exhaustionReduced);
  }
  ctx.spellSlotCastThisTurn = false;
  return payload;
}

export function resolveLongRest(ctx: SrdEffectContext, bus?: EffectBus) {
  const payload = {
    ctx,
    exhaustionReduced: 1, // SRD 5.2 p. 180: Long Rest reduces Exhaustion by 1
    isElvenTrance: false,
    requiredHours: 8,
    restoredFeatures: [] as string[],
    logs: [] as string[],
  };
  if (bus) bus.emit('onLongRest', payload);
  ctx.exhaustionLevel = Math.max(0, ctx.exhaustionLevel - payload.exhaustionReduced);
  ctx.hp = ctx.maxHp;
  ctx.spellSlotCastThisTurn = false;
  payload.logs.push(`Descanso Longo (${payload.requiredHours}h): PV restaurados (${ctx.maxHp}), Exaustão atual = ${ctx.exhaustionLevel}.`);
  return payload;
}

export function resetTurnFlags(ctx: SrdEffectContext): void {
  ctx.spellSlotCastThisTurn = false;
}
