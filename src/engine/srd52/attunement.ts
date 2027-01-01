/**
 * SRD 5.2 Magic Item Attunement Engine (pp. 102-103, 204-208):
 * - Max 3 attuned items (4 for Rogue Thief lv 13+)
 * - No duplicate copies of the same item attuned simultaneously
 * - Auto-break on death or >100 ft for 24h
 * - Cursed items cannot be voluntarily unattuned without Remove Curse
 */

import type { SrdMagicItemEntry } from '../../data/srd52/magicItems';
import type { SrdClassId } from '../../data/srd52/progression';
import { getMaxAttunementSlots } from './classFeatures';

export interface AttunedItemRecord {
  itemId: string;
  nameEn: string;
  cursed: boolean;
  chargesRemaining?: number | null;
  maxCharges?: number | null;
}

export function getAttunementLimit(
  classLevels: Partial<Record<SrdClassId, number>>,
  subclassIds: string[] = [],
): number {
  return getMaxAttunementSlots(classLevels, subclassIds);
}

export function canAttuneToItem(
  current: readonly AttunedItemRecord[],
  item: SrdMagicItemEntry,
  maxSlots: number,
): { allowed: boolean; reason?: string } {
  if (!item.requiresAttunement) {
    return { allowed: false, reason: 'Este item não requer Sintonia (Attunement).' };
  }
  if (current.length >= maxSlots) {
    return { allowed: false, reason: `Limite de Sintonia atingido (${current.length}/${maxSlots}).` };
  }
  if (current.some((c) => c.itemId === item.id)) {
    return { allowed: false, reason: `Não é possível sintonizar duas cópias de "${item.nameEn}".` };
  }
  return { allowed: true };
}

export function attuneToItem(
  current: readonly AttunedItemRecord[],
  item: SrdMagicItemEntry,
  maxSlots: number,
): { next: AttunedItemRecord[]; ok: boolean; reason?: string } {
  const check = canAttuneToItem(current, item, maxSlots);
  if (!check.allowed) {
    return { next: [...current], ok: false, reason: check.reason };
  }
  return {
    next: [
      ...current,
      {
        itemId: item.id,
        nameEn: item.nameEn,
        cursed: item.cursed,
        chargesRemaining: item.charges,
        maxCharges: item.charges,
      },
    ],
    ok: true,
  };
}

export function endAttunement(
  current: readonly AttunedItemRecord[],
  itemId: string,
  options?: { hasRemoveCurse?: boolean; forcedByDeathOrDistance?: boolean },
): { next: AttunedItemRecord[]; ok: boolean; reason?: string } {
  const target = current.find((c) => c.itemId === itemId);
  if (!target) {
    return { next: [...current], ok: false, reason: 'Item não está sintonizado.' };
  }
  if (target.cursed && !options?.hasRemoveCurse && !options?.forcedByDeathOrDistance) {
    return {
      next: [...current],
      ok: false,
      reason: `"${target.nameEn}" é amaldiçoado: requer Remove Curse para encerrar a Sintonia.`,
    };
  }
  return {
    next: current.filter((c) => c.itemId !== itemId),
    ok: true,
  };
}

/** Recharge "The Next Dawn" charges. */
export function rechargeAtDawn(
  record: AttunedItemRecord,
  recovered: number,
): AttunedItemRecord {
  if (record.maxCharges === null || record.maxCharges === undefined) return record;
  const cur = record.chargesRemaining ?? 0;
  return {
    ...record,
    chargesRemaining: Math.min(record.maxCharges, cur + Math.max(0, Math.trunc(recovered))),
  };
}
