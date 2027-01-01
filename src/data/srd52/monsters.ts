/**
 * Complete SRD 5.2 Bestiary Catalog: 234 Monsters A-Z + 95 Animals = 329 Stat Blocks (pp. 255-361).
 */

import monstersData from './generated/monsters.json';

export interface SrdMonsterAbilities {
  STR: number;
  DEX: number;
  CON: number;
  INT: number;
  WIS: number;
  CHA: number;
}

export interface SrdMonsterEntry {
  id: string;
  nameEn: string;
  category: 'monster' | 'animal';
  size: string;
  type: string;
  tags: string[];
  alignment: string;
  ac: number;
  initiative: number;
  hp: number;
  hitDice: string;
  speed: string;
  abilities: SrdMonsterAbilities;
  saves: SrdMonsterAbilities;
  skills: string | null;
  gear: string | null;
  vulnerabilities: string | null;
  resistances: string | null;
  immunities: string | null;
  senses: string | null;
  passivePerception: number;
  languages: string | null;
  cr: string;
  xp: number;
  pb: number;
  traits: string | null;
  actions: string | null;
  bonusActions: string | null;
  reactions: string | null;
  legendaryActions: string | null;
  page: number;
}

export const SRD_MONSTERS: readonly SrdMonsterEntry[] = monstersData as SrdMonsterEntry[];

export function getMonsterById(id: string): SrdMonsterEntry | undefined {
  return SRD_MONSTERS.find((m) => m.id === id);
}

export function searchMonsters(
  query: string,
  filters?: { category?: 'monster' | 'animal'; type?: string; maxCr?: number },
): SrdMonsterEntry[] {
  const q = query.trim().toLowerCase();
  return SRD_MONSTERS.filter((m) => {
    if (filters?.category && m.category !== filters.category) return false;
    if (filters?.type && m.type.toLowerCase() !== filters.type.toLowerCase()) return false;
    if (filters?.maxCr !== undefined) {
      const crNum = m.cr === '1/8' ? 0.125 : m.cr === '1/4' ? 0.25 : m.cr === '1/2' ? 0.5 : Number(m.cr);
      if (Number.isFinite(crNum) && crNum > filters.maxCr) return false;
    }
    if (!q) return true;
    return (
      m.nameEn.toLowerCase().includes(q) ||
      m.type.toLowerCase().includes(q) ||
      m.cr === q
    );
  });
}
