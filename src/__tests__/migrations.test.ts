import { beforeEach, describe, expect, it } from 'vitest';
import { CURRENT_SCHEMA_VERSION } from '../data/presets';
import { migrateCampaignState } from '../engine/migrations';
import {
  LEGACY_STORAGE_KEY,
  duplicateCampaignSlot,
  listSaveSlots,
  loadCampaignFromSlot,
  parseAndValidateImportedTome,
  saveCampaignToSlot,
} from '../engine/storage';

describe('Migração de Saves e Persistência Multi-Slot', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('migra save legado v1 (itens como strings, sem UUID/XP/ouro) para schemaVersion 2', () => {
    const legacySave = {
      scenarioKey: 'general',
      title: 'Estrada Real de Valedor',
      memory: 'Memória antiga',
      hero: {
        name: 'Kaelen Legado',
        archetype: 'Arqueiro',
        hp: 10,
        maxHp: 14,
        stats: { FOR: 12, DES: 16, CON: 13, INT: 11, SAB: 14, CAR: 10 },
        equipped: {
          head: 'Capuz de Couro Simples',
          armor: 'Roupa de Couro Simples',
          melee: 'Espada Simples',
          ranged: 'Arco Simples',
          offhand: null,
          hands: null,
          boots: null,
          relic: null,
        },
        backpack: ['Elmo de Ferro Simples', 'Poção de Cura Simples'],
      },
      codex: [{ name: 'Estrada Real', note: 'Nota antiga' }],
      messages: [{ role: 'dm', text: 'Abertura legada.' }],
    };

    const migrated = migrateCampaignState(legacySave);
    expect(migrated.schemaVersion).toBe(CURRENT_SCHEMA_VERSION);
    expect(migrated.hero.name).toBe('Kaelen Legado');
    expect(migrated.hero.equipped.head?.name).toBe('Capuz de Couro Simples');
    expect(migrated.hero.equipped.head?.id).toBeTruthy();
    expect(migrated.hero.equipped.offhand).toBeNull();
    expect(migrated.hero.backpack).toHaveLength(2);
    expect(migrated.hero.backpack[0].id).toBeTruthy();
    expect(migrated.hero.currency.gold).toBeGreaterThanOrEqual(0);
    expect(migrated.messages[0].id).toBeTruthy();
    expect(migrated.codex[0].id).toBeTruthy();
    expect(migrated.quests.length).toBeGreaterThanOrEqual(1);
  });

  it('valida importação de Tomo JSON e rejeita arquivos inválidos', () => {
    const bad = parseAndValidateImportedTome('não é json');
    expect(bad.ok).toBe(false);

    const incomplete = parseAndValidateImportedTome(JSON.stringify({ title: 'Sem herói' }));
    expect(incomplete.ok).toBe(false);

    const good = parseAndValidateImportedTome(
      JSON.stringify({ hero: { name: 'Lyra', backpack: ['Adaga Simples'] } }),
    );
    expect(good.ok).toBe(true);
    if (good.ok) {
      expect(good.state.hero.name).toBe('Lyra');
      expect(good.state.hero.backpack[0].name).toBe('Adaga Simples');
    }
  });

  it('gerencia até 5 slots e migra save legado para o Slot 1', () => {
    localStorage.setItem(
      LEGACY_STORAGE_KEY,
      JSON.stringify({ hero: { name: 'Antigo', equipped: {}, backpack: [] } }),
    );

    const slots = listSaveSlots();
    expect(slots).toHaveLength(5);
    expect(slots[0]?.heroName).toBe('Antigo');

    const loaded = loadCampaignFromSlot(0);
    expect(loaded).not.toBeNull();
    if (loaded) saveCampaignToSlot(0, loaded);

    const dup = duplicateCampaignSlot(0, 1);
    expect(dup?.slotIndex).toBe(1);
    expect(loadCampaignFromSlot(1)?.title).toContain('(Cópia)');
  });
});
