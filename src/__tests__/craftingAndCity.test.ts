import { describe, expect, it } from 'vitest';
import {
  AMMO_TYPES,
  BAG_EXPANSION_TIERS,
  CRAFTING_RECIPES,
  ITEM_SETS,
  MATERIAL_CATALOG,
  RUNES_CATALOG,
} from '../data/crafting';
import {
  INITIAL_CONTRACTS,
  INITIAL_FACTIONS,
  MOUNT_CATALOG,
  PET_CATALOG,
  READABLE_BOOKS,
  RECRUITABLE_COMPANIONS,
  SAMPLE_PUZZLE,
} from '../data/worldContent';

describe('Catálogos de Forja, Alquimia, Culinária & Conteúdo de Mundo', () => {
  it('mantém receitas válidas usando materiais catalogados', () => {
    expect(CRAFTING_RECIPES.length).toBeGreaterThanOrEqual(6);
    for (const rec of CRAFTING_RECIPES) {
      for (const mat of Object.keys(rec.materials)) {
        expect(MATERIAL_CATALOG).toContain(mat);
      }
    }
    expect(RUNES_CATALOG.length).toBeGreaterThanOrEqual(4);
    expect(ITEM_SETS.length).toBeGreaterThanOrEqual(3);
    expect(Object.keys(AMMO_TYPES)).toContain('incendiaria');
    expect(BAG_EXPANSION_TIERS[0].capacity).toBe(12);
  });

  it('possui companheiros, pets, montarias, facções, contratos e enigma válidos', () => {
    expect(RECRUITABLE_COMPANIONS.length).toBeGreaterThanOrEqual(3);
    expect(PET_CATALOG.length).toBeGreaterThanOrEqual(3);
    expect(MOUNT_CATALOG.length).toBeGreaterThanOrEqual(3);
    expect(INITIAL_FACTIONS.length).toBe(4);
    expect(INITIAL_CONTRACTS.length).toBeGreaterThanOrEqual(3);
    expect(READABLE_BOOKS.length).toBeGreaterThanOrEqual(2);
    expect(SAMPLE_PUZZLE.solution.length).toBe(SAMPLE_PUZZLE.symbols.length);
  });
});
