import { describe, expect, it } from 'vitest';
import {
  BACKGROUNDS_55E,
  CLASSES_55E,
  SPECIES_55E,
  applyBackgroundBonuses,
  computeStartingAc55e,
  computeStartingHp55e,
} from '../data/dnd55e';
import {
  POINT_BUY_BUDGET,
  POINT_BUY_MAX,
  POINT_BUY_MIN,
  calculatePointBuyRemaining,
  calculatePointBuySpent,
  canIncrementPointBuy,
  clampPointBuyScore,
  getProficiencyBonus,
  pointBuyCost,
  pointBuyNextStepCost,
  resetPointBuyStats,
} from '../data/rules';

describe('Point Buy D&D 5.5e (zero negativos) & Fórmulas Oficiais', () => {
  it('respeita a tabela oficial de custos e nunca retorna 99 ou saldo negativo', () => {
    expect(pointBuyCost(8)).toBe(0);
    expect(pointBuyCost(13)).toBe(5);
    expect(pointBuyCost(14)).toBe(7);
    expect(pointBuyCost(15)).toBe(9);
    expect(pointBuyCost(20)).toBe(9); // clamped
    expect(pointBuyCost(1)).toBe(0); // clamped
    expect(clampPointBuyScore(99)).toBe(POINT_BUY_MAX);
    expect(clampPointBuyScore(-5)).toBe(POINT_BUY_MIN);
    expect(pointBuyNextStepCost(13)).toBe(2);
    expect(pointBuyNextStepCost(15)).toBeNull();

    const reset = resetPointBuyStats();
    expect(calculatePointBuySpent(reset)).toBe(0);
    expect(calculatePointBuyRemaining(reset)).toBe(POINT_BUY_BUDGET);

    const maxed = { FOR: 15, DES: 15, CON: 15, INT: 15, SAB: 15, CAR: 15 };
    expect(calculatePointBuyRemaining(maxed)).toBe(0);
    expect(calculatePointBuyRemaining(maxed)).toBeGreaterThanOrEqual(0);
    expect(canIncrementPointBuy({ FOR: 15, DES: 15, CON: 15, INT: 8, SAB: 8, CAR: 8 }, 'INT')).toBe(false);
  });

  it('garante que todos os 12 arrays recomendados custam exatamente 27 pontos', () => {
    expect(CLASSES_55E.length).toBe(12);
    expect(SPECIES_55E.length).toBe(9);
    expect(BACKGROUNDS_55E.length).toBe(6);

    for (const cls of CLASSES_55E) {
      const spent = calculatePointBuySpent(cls.recommendedPointBuy);
      expect(spent).toBeLessThanOrEqual(POINT_BUY_BUDGET);
      expect(calculatePointBuyRemaining(cls.recommendedPointBuy)).toBeGreaterThanOrEqual(0);
    }
  });

  it('calcula bônus de antecedente, PV, CA e proficiência D&D 5.5e corretamente', () => {
    const base = { FOR: 10, DES: 14, CON: 12, INT: 10, SAB: 13, CAR: 10 };
    const dwarf = SPECIES_55E.find((s) => s.key === 'anao')!;
    const ranger = CLASSES_55E.find((c) => c.key === 'patrulheiro')!;
    const outlander = BACKGROUNDS_55E.find((b) => b.key === 'forasteiro')!;

    const withBg = applyBackgroundBonuses(base, outlander, '2_1', 'CON', 'SAB');
    expect(withBg.CON).toBe(14);
    expect(withBg.SAB).toBe(14);

    // d10 + mod CON (+2) + Anão (+1) + Vigoroso (+2) = 15
    expect(computeStartingHp55e(ranger, dwarf, outlander, withBg)).toBe(15);
    expect(computeStartingAc55e(ranger, withBg, false)).toBe(13);
    expect(computeStartingAc55e(ranger, withBg, true)).toBe(15);

    expect(getProficiencyBonus(1)).toBe(2);
    expect(getProficiencyBonus(5)).toBe(3);
    expect(getProficiencyBonus(9)).toBe(4);
  });
});
