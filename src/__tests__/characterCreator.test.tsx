import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { HomeView } from '../components/HomeView';
import { HERO_PRESETS, createCampaignState } from '../data/presets';
import {
  deleteCharacterSheet,
  listSavedSheets,
  parseCharacterSheetJson,
  saveCharacterSheet,
} from '../engine/characterSheets';

describe('Forja Ampliada de Ficha de Personagem', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('salva, lista, exclui e valida fichas em JSON na biblioteca', () => {
    const sheet = {
      id: 'sheet-1',
      presetId: 'kaelen',
      name: 'Alaric',
      race: 'Elfo',
      archetype: 'Patrulheiro',
      background: 'Forasteiro das Matas',
      alignment: 'Neutro e Bom',
      backstory: 'Defensor das fronteiras do norte.',
      portraitId: 'archer' as const,
      stats: { FOR: 10, DES: 15, CON: 12, INT: 13, SAB: 14, CAR: 8 },
      proficiencies: ['Furtividade' as const, 'Percepção' as const, 'Sobrevivência' as const],
      equipped: { ...HERO_PRESETS[0].equipped },
      startingGold: 45,
      updatedAt: Date.now(),
    };

    saveCharacterSheet(sheet);
    expect(listSavedSheets()).toHaveLength(1);
    expect(listSavedSheets()[0].name).toBe('Alaric');

    const imported = parseCharacterSheetJson(JSON.stringify(sheet));
    expect(imported.ok).toBe(true);
    if (imported.ok) {
      expect(imported.sheet.race).toBe('Elfo');
      expect(imported.sheet.startingGold).toBe(45);
    }

    const invalid = parseCharacterSheetJson('{"semNome": true}');
    expect(invalid.ok).toBe(false);

    deleteCharacterSheet('sheet-1');
    expect(listSavedSheets()).toHaveLength(0);
  });

  it('aplica campos customizados da ficha ao criar a campanha', () => {
    const state = createCampaignState('general', HERO_PRESETS[0], '', {
      name: 'Seraphina',
      race: 'Meio-Elfo',
      archetype: 'Paladina Solar',
      background: 'Nobre Exilado',
      alignment: 'Leal e Bom',
      backstory: 'Juramentada a restaurar a linhagem caída.',
      stats: { FOR: 14, DES: 10, CON: 14, INT: 10, SAB: 12, CAR: 15 },
      proficiencies: ['Persuasão', 'Atletismo', 'Percepção'],
      equipped: { ...HERO_PRESETS[0].equipped, melee: 'Espada Longa de Prata' },
      startingGold: 60,
    });

    expect(state.hero.name).toBe('Seraphina');
    expect(state.hero.race).toBe('Meio-Elfo');
    expect(state.hero.background).toBe('Nobre Exilado');
    expect(state.hero.alignment).toBe('Leal e Bom');
    expect(state.hero.currency.gold).toBe(60);
    expect(state.hero.equipped.melee?.name).toBe('Espada Longa de Prata');
    expect(state.hero.proficiencies).toEqual(['Persuasão', 'Atletismo', 'Percepção']);
    expect(state.memory).toContain('Juramentada a restaurar');
    expect(state.codex[0].name).toBe('Origem de Seraphina');
  });

  it('abre a aba Forja de Ficha de Personagem, aplica Array Padrão e salva na biblioteca', () => {
    const onBeginQuest = vi.fn();
    render(
      <HomeView
        skin="obsidian"
        theme="grimoire"
        homeDemoVal={20}
        homeDemoCaption="Pronto"
        saveSlots={[null, null, null, null, null]}
        activeSlotIndex={0}
        onSelectSkin={vi.fn()}
        onSelectTheme={vi.fn()}
        onOpenSettings={vi.fn()}
        onOpenOnboarding={vi.fn()}
        onResumeSlot={vi.fn()}
        onDuplicateSlot={vi.fn()}
        onDeleteSlot={vi.fn()}
        onImportSaveFile={vi.fn()}
        onDemoRoll={vi.fn()}
        onBeginQuest={onBeginQuest}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: /Forja de Ficha de Personagem/i }));
    expect(screen.getByText(/Criação de Ficha de Personagem/i)).toBeInTheDocument();
    expect(screen.getByText(/I\. Arquétipo Base/i)).toBeInTheDocument();
    expect(screen.getByText(/V\. Equipamento Inicial/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Array Padrão/i }));
    expect(screen.getByText(/Array Padrão.*aplicado/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Salvar na Biblioteca/i }));
    expect(listSavedSheets()).toHaveLength(1);
  });
});
