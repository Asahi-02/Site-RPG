import { describe, expect, it } from 'vitest';
import {
  BASIC_ARMORY_CATALOG,
  computeEquipmentTotals,
  createItem,
  formatCurrency,
  getItemProfile,
  getSellValueGold,
  normalizeCurrency,
} from '../data/items';
import { HERO_PRESETS } from '../data/presets';

describe('Sistema de Itens e Economia (items.ts)', () => {
  it('classifica corretamente poções, armas, armaduras e relíquias', () => {
    const potion = getItemProfile('Poção de Cura Simples');
    expect(potion.consumable).toBe(true);
    expect(potion.stackable).toBe(true);
    expect(potion.slot).toBeNull();
    expect(potion.healAmount).toBe(6);

    const greater = getItemProfile('Elixir Maior de Vitalidade');
    expect(greater.healAmount).toBe(10);
    expect(greater.rarity).toBe('incomum');

    const sword = getItemProfile('Espada Longa de Prata');
    expect(sword.slot).toBe('melee');
    expect(sword.damageDice).toBe('d12');
    expect(sword.rarity).toBe('raro');

    const dagger = getItemProfile('Adaga Simples');
    expect(dagger.damageDice).toBe('d4');
    expect(dagger.slot).toBe('offhand');

    const axe = getItemProfile('Machado de Batalha');
    expect(axe.damageDice).toBe('d10');

    const shield = getItemProfile('Escudo do Leão');
    expect(shield.slot).toBe('offhand');
    expect(shield.ac).toBeGreaterThanOrEqual(2);
  });

  it('atribui UUID único a cada instância de item criada', () => {
    const a = createItem('Poção de Cura Simples');
    const b = createItem('Poção de Cura Simples');
    expect(a.id).toBeTruthy();
    expect(b.id).toBeTruthy();
    expect(a.id).not.toBe(b.id);
  });

  it('calcula corretamente CA, ATQ e dado de dano considerando encantamentos e bênçãos', () => {
    const hero = {
      stats: { FOR: 14, DES: 16, CON: 12, INT: 10, SAB: 10, CAR: 10 },
      equipped: {
        head: createItem('Elmo de Ferro Simples'),
        armor: createItem('Roupa de Couro Simples'),
        melee: createItem('Espada Simples', {
          enchantment: { label: 'Afiada', atkBonus: 1, acBonus: 0, turnsRemaining: 5 },
        }),
        ranged: null,
        offhand: createItem('Escudo de Madeira Simples'),
        hands: null,
        boots: null,
        relic: null,
      },
      conditions: [
        { id: 'c1', type: 'abencoado' as const, label: 'Abençoado', turnsRemaining: 2, description: '' },
      ],
    };

    const totals = computeEquipmentTotals(hero);
    // D&D 5.5e (MARINA-05): Couro(11) + DES(+3) + Escudo(+2) + Elmo de Ferro(+1) + Abençoado(+1) = 18
    expect(totals.ac).toBe(18);
    // Espada(1) + Afiação(1) = 2
    expect(totals.atkBonus).toBe(2);
    expect(totals.weaponDamageDice).toBe('d8');
  });

  it('normaliza moedas e calcula preço de venda (50%)', () => {
    const norm = normalizeCurrency({ gold: 2, silver: 15, copper: 25 });
    expect(norm).toEqual({ gold: 3, silver: 7, copper: 5 });
    expect(formatCurrency(norm)).toBe('3 PO • 7 PP • 5 PC');

    const item = createItem('Cota de Malha Simples', { value: 40 });
    expect(getSellValueGold(item)).toBe(20);
  });

  it('mantém todos os 8 arquétipos com 8/8 slots equipados e catálogo expandido', () => {
    expect(HERO_PRESETS).toHaveLength(8);
    HERO_PRESETS.forEach((p) => {
      const filled = Object.values(p.equipped).filter(Boolean).length;
      expect(filled).toBe(8);
      expect(p.proficiencies.length).toBeGreaterThanOrEqual(2);
      expect(p.classAbility.name).toBeTruthy();
    });
    expect(BASIC_ARMORY_CATALOG.length).toBeGreaterThanOrEqual(20);
  });
});
