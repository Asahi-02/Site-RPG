/**
 * Complete SRD 5.2 Magic Items A-Z Catalog (242 items, pp. 204-250).
 */

import magicItemsData from './generated/magicItems.json';

export interface SrdMagicItemEntry {
  id: string;
  nameEn: string;
  category: string;
  subtype: string | null;
  rarity: string;
  subtitle: string;
  requiresAttunement: boolean;
  attunementPrereq: string | null;
  cursed: boolean;
  charges: number | null;
  description: string;
  page: number;
}

export const SRD_MAGIC_ITEMS: readonly SrdMagicItemEntry[] = magicItemsData as SrdMagicItemEntry[];

/** Official SRD 5.2 Magic Item Rarities & Base Values (p. 204). */
export const SRD_MAGIC_ITEM_RARITY_VALUE_GP: Record<string, { valueGp: number; craftingDays: number; labelPt: string }> = {
  Common: { valueGp: 100, craftingDays: 5, labelPt: 'Comum' },
  Uncommon: { valueGp: 400, craftingDays: 10, labelPt: 'Incomum' },
  Rare: { valueGp: 4000, craftingDays: 50, labelPt: 'Raro' },
  'Very Rare': { valueGp: 40000, craftingDays: 125, labelPt: 'Muito Raro' },
  Legendary: { valueGp: 200000, craftingDays: 250, labelPt: 'Lendário' },
  Artifact: { valueGp: 0, craftingDays: 0, labelPt: 'Artefato' },
  Varies: { valueGp: 0, craftingDays: 0, labelPt: 'Variável' },
};

export function getMagicItemById(id: string): SrdMagicItemEntry | undefined {
  return SRD_MAGIC_ITEMS.find((m) => m.id === id);
}

export function searchMagicItems(
  query: string,
  filters?: { category?: string; rarity?: string; requiresAttunement?: boolean },
): SrdMagicItemEntry[] {
  const q = query.trim().toLowerCase();
  return SRD_MAGIC_ITEMS.filter((item) => {
    if (filters?.category && item.category.toLowerCase() !== filters.category.toLowerCase()) return false;
    if (filters?.rarity && item.rarity.toLowerCase() !== filters.rarity.toLowerCase()) return false;
    if (filters?.requiresAttunement !== undefined && item.requiresAttunement !== filters.requiresAttunement) return false;
    if (!q) return true;
    return (
      item.nameEn.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q) ||
      item.description.toLowerCase().includes(q)
    );
  });
}
