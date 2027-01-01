import { z } from 'zod';
import { HERO_PRESETS } from '../data/presets';
import type { SavedCharacterSheet, SkillName, SlotKey } from '../types/rpg';
import { clamp, generateId } from '../utils/id';

export const CHARACTER_SHEETS_STORAGE_KEY = 'cronicas_d20_saved_sheets_v1';

export const RACES = [
  'Humano',
  'Elfo',
  'Anão',
  'Meio-Elfo',
  'Halfling',
  'Draconato',
  'Tiefling',
  'Gnomo',
  'Orc',
  'Golias',
];

export const BACKGROUNDS = [
  'Aventureiro da Estrada',
  'Soldado Veterano',
  'Acólito do Templo',
  'Sábio Arquivista',
  'Forasteiro das Matas',
  'Nobre Exilado',
  'Artista de Taverna',
  'Órfão das Sombras',
];

export const ALIGNMENTS = [
  'Leal e Bom',
  'Neutro e Bom',
  'Caótico e Bom',
  'Leal e Neutro',
  'Neutro Verdadeiro',
  'Caótico e Neutro',
  'Leal e Mau',
  'Neutro e Mau',
  'Caótico e Mau',
];

export const MEDIEVAL_NAMES = [
  'Alaric',
  'Rowena',
  'Garrick',
  'Isolde',
  'Theron',
  'Seraphina',
  'Dorian',
  'Freya',
  'Cassian',
  'Astrid',
  'Baelor',
  'Morgana',
  'Valkor',
  'Helena',
  'Oswin',
  'Nyra',
];

export const STANDARD_ARRAY = [15, 14, 13, 12, 10, 8] as const;

const SheetSchema = z.object({
  id: z.string().min(1).optional(),
  presetId: z.string().optional(),
  name: z.string().min(1).max(60),
  race: z.string().max(40).optional(),
  archetype: z.string().min(1).max(60),
  background: z.string().max(60).optional(),
  alignment: z.string().max(40).optional(),
  backstory: z.string().max(1500).optional(),
  portraitId: z
    .enum(['archer', 'knight', 'mage', 'rogue', 'paladin', 'barbarian', 'bard', 'cleric'])
    .optional(),
  portraitUrl: z.string().optional(),
  stats: z.object({
    FOR: z.coerce.number().transform((n) => clamp(Math.round(n), 3, 20)),
    DES: z.coerce.number().transform((n) => clamp(Math.round(n), 3, 20)),
    CON: z.coerce.number().transform((n) => clamp(Math.round(n), 3, 20)),
    INT: z.coerce.number().transform((n) => clamp(Math.round(n), 3, 20)),
    SAB: z.coerce.number().transform((n) => clamp(Math.round(n), 3, 20)),
    CAR: z.coerce.number().transform((n) => clamp(Math.round(n), 3, 20)),
  }),
  proficiencies: z.array(z.string()).max(6).optional(),
  equipped: z.record(z.string()).optional(),
  startingGold: z.coerce.number().optional(),
  updatedAt: z.number().optional(),
});

export function listSavedSheets(): SavedCharacterSheet[] {
  try {
    const raw = localStorage.getItem(CHARACTER_SHEETS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((x): x is SavedCharacterSheet => Boolean(x && x.id && x.name));
  } catch {
    return [];
  }
}

export function saveCharacterSheet(sheet: SavedCharacterSheet): SavedCharacterSheet[] {
  const existing = listSavedSheets().filter((s) => s.id !== sheet.id);
  const next = [{ ...sheet, updatedAt: Date.now() }, ...existing].slice(0, 20);
  try {
    localStorage.setItem(CHARACTER_SHEETS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore quota errors
  }
  return next;
}

export function deleteCharacterSheet(id: string): SavedCharacterSheet[] {
  const next = listSavedSheets().filter((s) => s.id !== id);
  try {
    localStorage.setItem(CHARACTER_SHEETS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function exportCharacterSheetJson(sheet: SavedCharacterSheet): void {
  const blob = new Blob([JSON.stringify(sheet, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `ficha-${sheet.name.toLowerCase().replace(/\s+/g, '-')}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export function parseCharacterSheetJson(
  rawJson: string,
): { ok: true; sheet: SavedCharacterSheet } | { ok: false; error: string } {
  try {
    const parsed: unknown = JSON.parse(rawJson);
    const result = SheetSchema.safeParse(parsed);
    if (!result.success) {
      return {
        ok: false,
        error: 'Arquivo de ficha inválido. Verifique se contém nome, classe e atributos válidos.',
      };
    }
    const d = result.data;
    const preset = HERO_PRESETS.find((p) => p.id === d.presetId) || HERO_PRESETS[0];
    const eq: Record<SlotKey, string> = {
      head: d.equipped?.head ?? preset.equipped.head,
      armor: d.equipped?.armor ?? preset.equipped.armor,
      melee: d.equipped?.melee ?? preset.equipped.melee,
      ranged: d.equipped?.ranged ?? preset.equipped.ranged,
      offhand: d.equipped?.offhand ?? preset.equipped.offhand,
      hands: d.equipped?.hands ?? preset.equipped.hands,
      boots: d.equipped?.boots ?? preset.equipped.boots,
      relic: d.equipped?.relic ?? preset.equipped.relic,
    };
    const validSkills: SkillName[] = [
      'Furtividade',
      'Percepção',
      'Persuasão',
      'Atletismo',
      'Arcanismo',
      'Sobrevivência',
    ];
    const profs = (d.proficiencies || preset.proficiencies).filter((s): s is SkillName =>
      validSkills.includes(s as SkillName),
    );
    return {
      ok: true,
      sheet: {
        id: d.id || generateId(),
        presetId: preset.id,
        name: d.name.trim(),
        race: d.race?.trim() || 'Humano',
        archetype: d.archetype.trim(),
        background: d.background?.trim() || 'Aventureiro da Estrada',
        alignment: d.alignment?.trim() || 'Neutro e Bom',
        backstory: d.backstory?.trim() || '',
        portraitId: d.portraitId || preset.portraitId,
        portraitUrl: d.portraitUrl,
        stats: d.stats,
        proficiencies: profs.length > 0 ? profs.slice(0, 3) : [...preset.proficiencies],
        equipped: eq,
        startingGold:
          typeof d.startingGold === 'number' && Number.isFinite(d.startingGold)
            ? clamp(Math.round(d.startingGold), 0, 500)
            : preset.startingGold,
        updatedAt: d.updatedAt || Date.now(),
      },
    };
  } catch {
    return { ok: false, error: 'Não foi possível ler o JSON da ficha.' };
  }
}
