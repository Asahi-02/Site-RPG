import { z } from 'zod';
import { migrateCampaignState } from './migrations';
import type { CampaignState, SaveSlotMeta } from '../types/rpg';

export const MAX_SAVE_SLOTS = 5;
export const LEGACY_STORAGE_KEY = 'cronicas_d20_react_v1';
export const ACTIVE_SLOT_KEY = 'cronicas_d20_active_slot_v2';

export function getSlotStorageKey(slotIndex: number): string {
  return `cronicas_d20_slot_${slotIndex}_v2`;
}

export function extractSlotMeta(slotIndex: number, state: CampaignState): SaveSlotMeta {
  return {
    slotIndex,
    campaignId: state.id,
    heroName: state.hero.name,
    archetype: state.hero.archetype,
    level: state.hero.level,
    scenarioTitle: state.title,
    hp: state.hero.hp,
    maxHp: state.hero.maxHp,
    updatedAt: state.lastUpdatedAt || Date.now(),
  };
}

export function migrateLegacySaveIfNeeded(): void {
  try {
    const slot0 = localStorage.getItem(getSlotStorageKey(0));
    const legacy = localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!slot0 && legacy) {
      const parsed = JSON.parse(legacy);
      const migrated = migrateCampaignState(parsed);
      localStorage.setItem(getSlotStorageKey(0), JSON.stringify(migrated));
      localStorage.setItem(ACTIVE_SLOT_KEY, '0');
    }
  } catch {
    // Ignore corrupted legacy storage
  }
}

export function listSaveSlots(): Array<SaveSlotMeta | null> {
  migrateLegacySaveIfNeeded();
  const result: Array<SaveSlotMeta | null> = [];
  for (let i = 0; i < MAX_SAVE_SLOTS; i++) {
    try {
      const raw = localStorage.getItem(getSlotStorageKey(i));
      if (!raw) {
        result.push(null);
        continue;
      }
      const parsed = JSON.parse(raw);
      const state = migrateCampaignState(parsed);
      result.push(extractSlotMeta(i, state));
    } catch {
      result.push(null);
    }
  }
  return result;
}

export function getActiveSlotIndex(): number {
  try {
    const raw = localStorage.getItem(ACTIVE_SLOT_KEY);
    const num = Number(raw);
    if (Number.isInteger(num) && num >= 0 && num < MAX_SAVE_SLOTS) return num;
  } catch {
    // ignore
  }
  return 0;
}

export function setActiveSlotIndex(slotIndex: number): void {
  try {
    if (slotIndex >= 0 && slotIndex < MAX_SAVE_SLOTS) {
      localStorage.setItem(ACTIVE_SLOT_KEY, String(slotIndex));
    }
  } catch {
    // ignore
  }
}

export function loadCampaignFromSlot(slotIndex: number): CampaignState | null {
  try {
    const raw = localStorage.getItem(getSlotStorageKey(slotIndex));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return migrateCampaignState(parsed);
  } catch {
    return null;
  }
}

export function saveCampaignToSlot(slotIndex: number, state: CampaignState): void {
  try {
    const payload = JSON.stringify({ ...state, lastUpdatedAt: Date.now() });
    localStorage.setItem(getSlotStorageKey(slotIndex), payload);
    // Keep legacy key mirrored for backward compatibility with external tooling
    if (slotIndex === 0) {
      localStorage.setItem(LEGACY_STORAGE_KEY, payload);
    }
    setActiveSlotIndex(slotIndex);
  } catch {
    // ignore quota errors
  }
}

export function deleteCampaignSlot(slotIndex: number): void {
  try {
    localStorage.removeItem(getSlotStorageKey(slotIndex));
    if (slotIndex === 0) {
      localStorage.removeItem(LEGACY_STORAGE_KEY);
    }
  } catch {
    // ignore
  }
}

export function duplicateCampaignSlot(sourceSlot: number, targetSlot: number): SaveSlotMeta | null {
  if (targetSlot < 0 || targetSlot >= MAX_SAVE_SLOTS) return null;
  const source = loadCampaignFromSlot(sourceSlot);
  if (!source) return null;
  const copy: CampaignState = {
    ...source,
    id: `${source.id}-copy-${Date.now().toString(36)}`,
    title: source.title.includes('(Cópia)') ? source.title : `${source.title} (Cópia)`,
    lastUpdatedAt: Date.now(),
  };
  saveCampaignToSlot(targetSlot, copy);
  return extractSlotMeta(targetSlot, copy);
}

export function findFirstFreeSlot(slots: Array<SaveSlotMeta | null>): number {
  const idx = slots.findIndex((s) => s === null);
  return idx >= 0 ? idx : 0;
}

const ImportedCampaignSchema = z
  .object({
    hero: z.object({
      name: z.string().min(1),
    }).passthrough(),
    messages: z.array(z.any()).min(1).optional(),
  })
  .passthrough();

export function parseAndValidateImportedTome(rawJson: string): {
  ok: true;
  state: CampaignState;
} | {
  ok: false;
  error: string;
} {
  try {
    const parsed: unknown = JSON.parse(rawJson);
    const check = ImportedCampaignSchema.safeParse(parsed);
    if (!check.success) {
      return {
        ok: false,
        error: 'Arquivo JSON inválido: o tomo precisa conter ao menos os dados válidos do herói.',
      };
    }
    const migrated = migrateCampaignState(parsed);
    return { ok: true, state: migrated };
  } catch {
    return {
      ok: false,
      error: 'Não foi possível ler o arquivo: verifique se é um JSON válido exportado pelo Crônicas D20.',
    };
  }
}
