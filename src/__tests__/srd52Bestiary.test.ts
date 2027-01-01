import { describe, expect, it } from 'vitest';
import { SRD_MONSTERS, getMonsterById, searchMonsters } from '../data/srd52/monsters';
import {
  getFindFamiliarForms,
  getWildShapeForms,
  srdMonsterToActiveEnemy,
  srdMonsterToTacticalToken,
} from '../engine/srd52/bestiary';

describe('SRD 5.2 Complete Bestiary (329 Stat Blocks)', () => {
  it('loads all 234 monsters + 95 animals with zero missing entries', () => {
    expect(SRD_MONSTERS.length).toBe(329);
    expect(SRD_MONSTERS.filter((m) => m.category === 'monster')).toHaveLength(234);
    expect(SRD_MONSTERS.filter((m) => m.category === 'animal')).toHaveLength(95);
    expect(getMonsterById('knight')?.cr).toBe('3');
    expect(getMonsterById('iron_golem')?.cr).toBe('16');
    expect(getMonsterById('dragon_turtle')?.ac).toBe(20);
    expect(getMonsterById('aboleth')?.hp).toBe(150);
    expect(searchMonsters('Dragon').length).toBeGreaterThanOrEqual(20);
  });

  it('filters Druid Wild Shape by level/CR/fly speed, Find Familiar & converts to tactical tokens', () => {
    const lv2 = getWildShapeForms(2);
    expect(lv2.length).toBeGreaterThan(10);
    expect(lv2.some((m) => /\bfly\b/i.test(m.speed))).toBe(false);

    const lv8 = getWildShapeForms(8);
    expect(lv8.length).toBeGreaterThan(lv2.length);
    expect(lv8.some((m) => /\bfly\b/i.test(m.speed))).toBe(true);

    const stdFam = getFindFamiliarForms(false);
    const chainFam = getFindFamiliarForms(true);
    expect(stdFam.length).toBeGreaterThanOrEqual(10);
    expect(chainFam.length).toBeGreaterThan(stdFam.length);

    const goblin = getMonsterById('goblin_warrior') ?? getMonsterById('goblin')!;
    const enemy = srdMonsterToActiveEnemy(goblin);
    expect(enemy.ac).toBe(goblin.ac);
    const tok = srdMonsterToTacticalToken(goblin, { x: 4, y: 3 });
    expect(tok.hp).toBe(goblin.hp);
    expect(tok.x).toBe(4);
  });
});
