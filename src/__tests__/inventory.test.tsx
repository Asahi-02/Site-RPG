import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { InventoryPanel } from '../components/InventoryPanel';
import { MAX_BAG_SLOTS, createItem } from '../data/items';
import { HERO_PRESETS, createCampaignState } from '../data/presets';
import { campaignReducer, type CampaignStoreState } from '../hooks/useCampaignReducer';

describe('Fluxo de Inventário (equipar, desequipar, trocar e mochila cheia 12/12)', () => {
  it('equipa, desequipa, troca e bloqueia perda silenciosa quando mochila atinge 12/12', () => {
    const base = createCampaignState('general', HERO_PRESETS[0]);
    const elmoInBag = base.hero.backpack.find((i) => i.name === 'Elmo de Ferro Simples')!;
    expect(elmoInBag).toBeTruthy();

    // Equipar e trocar com o Capuz
    let st: CampaignStoreState = { campaign: base, undoStack: [], effects: [] };
    st = campaignReducer(st, { type: 'EQUIP_FROM_BAG', bagItemId: elmoInBag.id, targetSlot: 'head' });
    expect(st.campaign.hero.equipped.head?.name).toBe('Elmo de Ferro Simples');
    expect(st.campaign.hero.backpack.some((i) => i.name === 'Capuz de Couro Simples')).toBe(true);

    // Encher mochila até 12/12 itens não empilháveis
    const fillerCount = MAX_BAG_SLOTS - st.campaign.hero.backpack.length;
    for (let i = 0; i < fillerCount; i++) {
      st = campaignReducer(st, {
        type: 'ADD_ITEM_OBJECT',
        item: createItem(`Relíquia Única ${i}`, { slot: null, stackable: false }),
      });
    }
    expect(st.campaign.hero.backpack).toHaveLength(MAX_BAG_SLOTS);

    // Tentar desequipar com mochila cheia -> deve emitir backpackFull e NÃO perder nenhum item!
    const overflowUnequip = campaignReducer(st, { type: 'UNEQUIP_SLOT', slot: 'head' });
    expect(overflowUnequip.campaign.hero.backpack).toHaveLength(MAX_BAG_SLOTS);
    expect(overflowUnequip.campaign.hero.equipped.head?.name).toBe('Elmo de Ferro Simples');
    expect(overflowUnequip.effects.some((e) => e.type === 'backpackFull')).toBe(true);

    // Tentar adicionar novo item com mochila cheia -> deve bloquear truncamento silencioso
    const newItem = createItem('Anel Misterioso', { stackable: false });
    const overflowAdd = campaignReducer(st, { type: 'ADD_ITEM_OBJECT', item: newItem });
    expect(overflowAdd.campaign.hero.backpack).toHaveLength(MAX_BAG_SLOTS);
    expect(overflowAdd.effects.some((e) => e.type === 'backpackFull')).toBe(true);

    // Substituição explícita remove apenas o escolhido e adiciona o novo
    const dropTarget = st.campaign.hero.backpack[0];
    const replaced = campaignReducer(st, {
      type: 'REPLACE_BACKPACK_ITEM',
      dropItemId: dropTarget.id,
      incomingItem: newItem,
      source: 'loot',
    });
    expect(replaced.campaign.hero.backpack).toHaveLength(MAX_BAG_SLOTS);
    expect(replaced.campaign.hero.backpack.some((i) => i.id === newItem.id)).toBe(true);
    expect(replaced.campaign.hero.backpack.some((i) => i.id === dropTarget.id)).toBe(false);
  });

  it('renderiza InventoryPanel com comparador, busca no arsenal e ações acessíveis', () => {
    const campaign = createCampaignState('general', HERO_PRESETS[0]);
    const onEquip = vi.fn();
    const onUnequip = vi.fn();

    render(
      <InventoryPanel
        hero={campaign.hero}
        lastAddedItemId={null}
        lastEquippedSlot={null}
        onUnequip={onUnequip}
        onEquipFromBag={onEquip}
        onAddItem={vi.fn()}
        onConsumeItem={vi.fn()}
        onDropItem={vi.fn()}
        onUseInScene={vi.fn()}
        onSharpenItem={vi.fn()}
        onEditForgedItem={vi.fn()}
        onOpenMerchant={vi.fn()}
        inCombat={false}
      />,
    );

    expect(screen.getByText(/Arsenal Equipado \(8\/8\)/i)).toBeInTheDocument();
    fireEvent.click(screen.getByText('Modo Mestre'));
    fireEvent.click(screen.getByText('+ Arsenal Básico'));
    expect(screen.getByPlaceholderText(/Buscar item no arsenal/i)).toBeInTheDocument();

    fireEvent.click(screen.getByText('Elmo de Ferro Simples'));
    expect(screen.getByText(/Comparação vs Capuz de Couro Simples/i)).toBeInTheDocument();
  });
});
