import { describe, expect, it } from 'vitest';
import { SRD_MAGIC_ITEMS, getMagicItemById, searchMagicItems } from '../data/srd52/magicItems';
import { attuneToItem, endAttunement, rechargeAtDawn } from '../engine/srd52/attunement';

describe('SRD 5.2 Magic Items A-Z & Attunement', () => {
  it('loads all 242 magic items with rarities and attunement flags', () => {
    expect(SRD_MAGIC_ITEMS.length).toBe(242);
    expect(getMagicItemById('bag_of_holding')?.rarity).toBe('Uncommon');
    expect(getMagicItemById('ring_of_protection')?.requiresAttunement).toBe(true);
    expect(getMagicItemById('mysterious_deck')?.rarity).toBe('Legendary');
    expect(searchMagicItems('Flame Tongue').length).toBeGreaterThanOrEqual(1);
  });

  it('enforces max 3 attunement slots (4 for Thief 13+), no duplicates, curses & dawn recharge', () => {
    const ring = getMagicItemById('ring_of_protection')!;
    const cloak = getMagicItemById('cloak_of_protection')!;
    const boots = getMagicItemById('winged_boots')!;
    const flame = getMagicItemById('flame_tongue')!;

    let att = attuneToItem([], ring, 3).next;
    expect(attuneToItem(att, ring, 3).ok).toBe(false); // duplicate blocked
    att = attuneToItem(att, cloak, 3).next;
    att = attuneToItem(att, boots, 3).next;
    expect(attuneToItem(att, flame, 3).ok).toBe(false); // 4th blocked for non-Thief 13+
    expect(attuneToItem(att, flame, 4).ok).toBe(true); // allowed for Thief 13+

    const cursed = [{ itemId: 'demo_curse', nameEn: 'Cursed Blade', cursed: true, chargesRemaining: 1, maxCharges: 5 }];
    expect(endAttunement(cursed, 'demo_curse').ok).toBe(false);
    expect(endAttunement(cursed, 'demo_curse', { hasRemoveCurse: true }).ok).toBe(true);
    expect(rechargeAtDawn(cursed[0], 3).chargesRemaining).toBe(4);
  });
});
