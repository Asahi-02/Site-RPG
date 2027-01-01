import { describe, expect, it } from 'vitest';
import { HERO_PRESETS, createCampaignState } from '../data/presets';
import {
  GRID_H,
  GRID_W,
  checkElementalCombo,
  computeCombatPreview,
  computeCoverBonus,
  createTacticalBattle,
  findShortestPath,
  generateArenaTiles,
  getAoECells,
  getDirectionalConeCells,
  getReachableCells,
  hasLineOfSight,
  isFlanking,
  resolveAoESaveDamage,
  stepEnemyAI,
  wouldProvokeAoO,
} from '../engine/tacticalEngine';

describe('Motor Tático Top-Down (10×8)', () => {
  it('gera arenas distintas para todos os 6 biomas', () => {
    const biomes = ['road', 'citadel', 'lava', 'ship', 'catacombs', 'tavern'] as const;
    for (const biome of biomes) {
      const tiles = generateArenaTiles(biome);
      expect(tiles).toHaveLength(GRID_H);
      expect(tiles[0]).toHaveLength(GRID_W);
      expect(tiles[3][0].terrain).toBe('exit');
    }
  });

  it('cria batalha, calcula casas alcançáveis, AoE e combos elementais', () => {
    const hero = createCampaignState('general', HERO_PRESETS[0]).hero;
    const enemy = {
      id: 'en_1',
      name: 'Bandido',
      hp: 14,
      maxHp: 14,
      ac: 12,
      intent: 'Ataque',
      damageDice: 'd6' as const,
      atkBonus: 2,
      xpReward: 40,
      goldReward: 15,
    };
    const battle = createTacticalBattle(hero, enemy, 'road');
    const heroTok = battle.tokens.find((t) => t.id === 'hero')!;
    const reachable = getReachableCells(battle, heroTok);
    expect(reachable.length).toBeGreaterThan(3);

    const aoe = getAoECells(battle, 1, 4, 5, 4, 'circle', 1);
    expect(aoe.length).toBe(9);

    const oilCombo = checkElementalCombo({ x: 4, y: 4, terrain: 'oil', elevation: 0 }, 'fogo');
    expect(oilCombo.newTerrain).toBe('fire');
    expect(oilCombo.bonusDamage).toBeGreaterThan(0);

    const waterCombo = checkElementalCombo({ x: 5, y: 0, terrain: 'water', elevation: 0 }, 'raio');
    expect(waterCombo.bonusDamage).toBeGreaterThan(0);
  });

  it('detecta flanqueamento, cobertura e ativa Fase 2 de chefe', () => {
    const hero = createCampaignState('dragon', HERO_PRESETS[1]).hero;
    const boss = {
      id: 'boss_1',
      name: 'Ignis',
      hp: 12,
      maxHp: 30,
      ac: 14,
      intent: 'Sopro',
      damageDice: 'd10' as const,
      atkBonus: 4,
      xpReward: 150,
      goldReward: 80,
    };
    const battle = createTacticalBattle(hero, boss, 'citadel');
    const heroTok = battle.tokens.find((t) => t.id === 'hero')!;
    const bossTok = battle.tokens.find((t) => t.id === 'boss_1')!;

    // Cover check across citadel pillar
    heroTok.x = 1;
    heroTok.y = 2;
    bossTok.x = 5;
    bossTok.y = 2;
    expect(['half', 'full']).toContain(computeCoverBonus(battle, heroTok, bossTok));

    // Flank check with ally opposite side
    heroTok.x = 4;
    heroTok.y = 3;
    bossTok.x = 5;
    bossTok.y = 3;
    battle.tokens.push({
      ...heroTok,
      id: 'ally_1',
      team: 'hero',
      x: 6,
      y: 3,
    });
    expect(isFlanking(battle, heroTok, bossTok)).toBe(true);

    // Boss phase 2 trigger when hp <= 50%
    const res = stepEnemyAI(battle, 'boss_1');
    const updatedBoss = res.state.tokens.find((t) => t.id === 'boss_1')!;
    expect(updatedBoss.bossPhase).toBe(2);
    expect(res.state.telegraphedZones.length).toBeGreaterThan(0);
  });

  it('ativa pânico por moral baixa e disparo automático de Vigília (Overwatch)', () => {
    const hero = createCampaignState('general', HERO_PRESETS[0]).hero;
    const enemy = {
      id: 'en_morale',
      name: 'Bandido Medroso',
      hp: 3,
      maxHp: 20,
      ac: 12,
      intent: 'Ataque',
      damageDice: 'd6' as const,
      atkBonus: 2,
      xpReward: 20,
      goldReward: 10,
    };
    const battle = createTacticalBattle(hero, enemy, 'road');
    battle.enemiesDefeated = 1;
    const panicRes = stepEnemyAI(battle, 'en_morale');
    const afterEnemy = panicRes.state.tokens.find((t) => t.id === 'en_morale')!;
    expect(afterEnemy.moraleBroken).toBe(true);

    // Overwatch test
    const battle2 = createTacticalBattle(hero, { ...enemy, id: 'en_ow', hp: 18, maxHp: 18 }, 'road');
    const heroTok = battle2.tokens.find((t) => t.id === 'hero')!;
    heroTok.overwatch = true;
    heroTok.attackRange = 5;
    const enTok = battle2.tokens.find((t) => t.id === 'en_ow')!;
    enTok.x = 4;
    enTok.y = 4;
    const owRes = stepEnemyAI(battle2, 'en_ow');
    expect(owRes.log).toMatch(/Vigília/);
  });

  it('calcula rota A*, AoO, cone direcional, LoS, prévia de acerto e salvaguarda', () => {
    const hero = createCampaignState('citadel', HERO_PRESETS[0]).hero;
    const enemy = {
      id: 'en_ast',
      name: 'Guarda',
      hp: 8,
      maxHp: 12,
      ac: 12,
      intent: 'Ataque',
      damageDice: 'd6' as const,
      atkBonus: 2,
      xpReward: 25,
      goldReward: 10,
    };
    const battle = createTacticalBattle(hero, enemy, 'citadel');
    const heroTok = battle.tokens.find((t) => t.id === 'hero')!;
    const enTok = battle.tokens.find((t) => t.id === 'en_ast')!;

    // A* around pillar
    const pathRes = findShortestPath(battle, 1, 2, 4, 2, 6);
    expect(pathRes).not.toBeNull();
    expect(pathRes!.path.length).toBeGreaterThanOrEqual(4);

    // LoS blocked by pillar at (3,2) in citadel
    expect(hasLineOfSight(battle, 1, 2, 5, 2)).toBe(false);
    expect(hasLineOfSight(battle, 1, 4, 5, 4)).toBe(true);

    // Directional cone
    const cone = getDirectionalConeCells(battle, 1, 4, 5, 4, 4);
    expect(cone.length).toBeGreaterThanOrEqual(4);

    // AoO check
    enTok.x = 2;
    enTok.y = 4;
    expect(wouldProvokeAoO(battle, heroTok, [{ x: 1, y: 4 }, { x: 0, y: 4 }])).toBe(true);

    // Combat preview & lethal skull
    heroTok.x = 2;
    heroTok.y = 4;
    enTok.x = 4;
    enTok.y = 4;
    const preview = computeCombatPreview(battle, heroTok, enTok, {
      baseDiceMax: 16,
      flatBonus: 4,
      element: 'fogo',
    });
    expect(preview.hitChancePct).toBeGreaterThan(0);
    expect(preview.isLethal).toBe(true);

    // Saving throw half damage
    const saved = resolveAoESaveDamage(10, 5, 20);
    expect(saved.saved).toBe(true);
    expect(saved.damage).toBe(5);
  });
});
