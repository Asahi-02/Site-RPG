import { describe, expect, it } from 'vitest';
import { CLASS_TREES, getClassTreeForPreset } from '../data/classTrees';
import { HERO_PRESETS } from '../data/presets';
import { DICE_SKIN_UNLOCKS, SCENARIO_PROGRESSION } from '../data/scenariosMeta';
import {
  createDefaultMetaProfile,
  decodeHeroBuildCode,
  encodeHeroBuildCode,
  exportFullProfileJson,
  importFullProfileJson,
  isScenarioUnlocked,
  isSkinUnlocked,
  recordScenarioVictory,
} from '../engine/metaProgression';

describe('Árvores de Classe & Meta-Progressão de Skins', () => {
  it('possui 8 árvores completas (16 subclasses) correspondentes aos arquétipos', () => {
    expect(Object.keys(CLASS_TREES).length).toBe(8);
    for (const preset of HERO_PRESETS) {
      const tree = getClassTreeForPreset(preset.id);
      expect(tree.subclasses).toHaveLength(2);
      expect(tree.nodes.length).toBeGreaterThanOrEqual(4);
    }
  });

  it('inicia apenas com Obsidiana Clássica desbloqueada e libera skins por cenário', () => {
    let profile = createDefaultMetaProfile();
    expect(isSkinUnlocked(profile, 'obsidian')).toBe(true);
    expect(isSkinUnlocked(profile, 'steel')).toBe(false);
    expect(isSkinUnlocked(profile, 'celestial')).toBe(false);
    expect(isScenarioUnlocked(profile, 'eclipse')).toBe(false);

    const win1 = recordScenarioVictory(profile, 'general', 'padrao', {
      heroName: 'Kaelen',
      archetype: 'Arqueiro',
      scenarioTitle: 'Estrada Real',
      level: 2,
      difficulty: 'padrao',
    });
    profile = win1.profile;
    expect(isSkinUnlocked(profile, 'steel')).toBe(true);
    expect(win1.newlyUnlockedSkins).toContain('steel');

    profile = recordScenarioVictory(profile, 'tavern', 'padrao', {
      heroName: 'Kaelen',
      archetype: 'Arqueiro',
      scenarioTitle: 'Taverna',
      level: 3,
      difficulty: 'padrao',
    }).profile;
    profile = recordScenarioVictory(profile, 'port', 'tatico', {
      heroName: 'Kaelen',
      archetype: 'Arqueiro',
      scenarioTitle: 'Porto',
      level: 4,
      difficulty: 'tatico',
    }).profile;

    expect(isScenarioUnlocked(profile, 'eclipse')).toBe(true);
    expect(Object.keys(SCENARIO_PROGRESSION)).toContain('eclipse');
    expect(Object.keys(DICE_SKIN_UNLOCKS)).toContain('celestial');
  });

  it('codifica e decodifica código de build e exporta/importa perfil global', () => {
    const code = encodeHeroBuildCode({
      name: 'Lyra',
      race: 'Elfo',
      archetype: 'Maga',
      presetId: 'elyndra',
      stats: { FOR: 8, DES: 14, CON: 12, INT: 15, SAB: 13, CAR: 10 },
      talents: ['mage_base_1'],
    });
    expect(code.startsWith('CD20-')).toBe(true);
    const decoded = decodeHeroBuildCode(code);
    expect(decoded?.name).toBe('Lyra');
    expect(decoded?.stats.INT).toBe(15);

    const profile = createDefaultMetaProfile();
    profile.unlockedSkins.push('ruby');
    const restored = importFullProfileJson(exportFullProfileJson(profile));
    expect(restored?.unlockedSkins).toContain('ruby');
    expect(importFullProfileJson('{"invalido":true}')).toBeNull();
  });
});
