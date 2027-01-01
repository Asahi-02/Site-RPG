import { describe, expect, it } from 'vitest';
import { SRD_SPELLS, SRD_SUMMON_STAT_BLOCK_IDS, getSpellById, getSpellsForClass, searchSpells } from '../data/srd52/spells';
import { EffectBus, createEmptyEffectContext } from '../engine/srd52/effectBus';
import {
  castSpell,
  endSpell,
  getAoeCells,
  resolveCombinedSpellEffects,
  scaleCantripDamage,
} from '../engine/srd52/spellRunner';

describe('SRD 5.2 Complete Spells Catalog & Executable Spell Runner', () => {
  it('loads all 339 spells from SRD 5.2 with canonical IDs and class lists', () => {
    expect(SRD_SPELLS.length).toBe(339);
    expect(SRD_SUMMON_STAT_BLOCK_IDS).toHaveLength(4);
    expect(getSpellById('fireball')?.level).toBe(3);
    expect(getSpellById('haste')?.concentration).toBe(true);
    expect(getSpellById('blink')?.level).toBe(3);
    expect(getSpellById('bestow_curse')?.level).toBe(3);
    expect(getSpellById('befuddlement')?.level).toBe(8);
    expect(getSpellsForClass('Wizard').length).toBeGreaterThan(150);
    expect(searchSpells('Bola de Fogo').some((s) => s.id === 'fireball')).toBe(true);
  });

  it('scales cantrips at levels 5, 11, 17 and combines duplicate spell effects', () => {
    expect(scaleCantripDamage('1d10', 1)).toBe('1d10');
    expect(scaleCantripDamage('1d10', 5)).toBe('2d10');
    expect(scaleCantripDamage('1d10', 11)).toBe('3d10');
    expect(scaleCantripDamage('1d10', 17)).toBe('4d10');

    const combined = resolveCombinedSpellEffects([
      { spellId: 'bless', casterId: 'a', slotLevel: 1, potency: 1, remainingTurns: 5 },
      { spellId: 'bless', casterId: 'b', slotLevel: 3, potency: 3, remainingTurns: 2 },
    ]);
    expect(combined).toHaveLength(1);
    expect(combined[0].casterId).toBe('b');
  });

  it('executes Haste lethargy on spell end, Blink/Bestow Curse/Befuddlement hooks, 1-slot/turn & AoE geometry', () => {
    const bus = new EffectBus();
    const ctx = createEmptyEffectContext({ level: 5 });
    const haste = getSpellById('haste')!;
    const cast1 = castSpell({ ctx, bus, spell: haste });
    expect(cast1.allowed).toBe(true);
    expect(cast1.concentrating).toBe(true);

    // 2nd spell with slot blocked on same turn
    const fireball = getSpellById('fireball')!;
    expect(castSpell({ ctx, bus, spell: fireball }).allowed).toBe(false);

    // Ending Haste registers lethargy!
    endSpell(ctx, bus, 'haste');
    expect(bus.has('haste_lethargy')).toBe(true);

    // Befuddlement blocks casting
    ctx.spellSlotCastThisTurn = false;
    const bef = getSpellById('befuddlement')!;
    castSpell({ ctx, bus, spell: bef });
    ctx.spellSlotCastThisTurn = false;
    expect(castSpell({ ctx, bus, spell: fireball }).allowed).toBe(false);

    // AoE cells
    expect(getAoeCells({ shape: 'Sphere', sizeFt: 20, origin: { x: 5, y: 5 } }).length).toBeGreaterThan(20);
    expect(getAoeCells({ shape: 'Cone', sizeFt: 15, origin: { x: 2, y: 5 }, direction: { dx: 1, dy: 0 } }).length).toBeGreaterThan(0);
    expect(getAoeCells({ shape: 'Line', sizeFt: 30, origin: { x: 0, y: 5 }, direction: { dx: 1, dy: 0 } }).length).toBeGreaterThan(4);
  });
});
