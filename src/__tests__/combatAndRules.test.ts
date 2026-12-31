import { describe, expect, it } from 'vitest';
import { HERO_PRESETS, SCENARIOS, SCENARIO_ORDER, createCampaignState } from '../data/presets';
import { calculatePointBuySpent, roll4d6DropLowest } from '../data/rules';
import { buildPolyhedronGeometry } from '../engine/dice3d';
import { campaignReducer, type CampaignStoreState } from '../hooks/useCampaignReducer';
import type { DieType } from '../types/rpg';

describe('Combate, Progressão, Dados 3D e Regras D20', () => {
  it('constroi geometrias 3D corretas para D4, D6, D8, D10, D12 e D20', () => {
    const expectedFaces: Record<DieType, number> = {
      d4: 4,
      d6: 6,
      d8: 8,
      d10: 10,
      d12: 12,
      d20: 20,
    };
    (Object.keys(expectedFaces) as DieType[]).forEach((die) => {
      const geom = buildPolyhedronGeometry(die);
      expect(geom.faces).toHaveLength(expectedFaces[die]);
    });
  });

  it('possui 8 cenários (7 prontos incluindo Endgame Abismo do Eclipse + custom) com nós de mapa e inimigos', () => {
    expect(SCENARIO_ORDER).toHaveLength(8);
    expect(SCENARIO_ORDER).toContain('eclipse');
    SCENARIO_ORDER.forEach((key) => {
      const sc = SCENARIOS[key];
      expect(sc.mapNodes.length).toBeGreaterThanOrEqual(4);
      expect(sc.enemies.length).toBeGreaterThanOrEqual(1);
      expect(sc.boss.name).toBeTruthy();
    });
  });

  it('processa XP, Subida de Nível e Descansos de forma pura', () => {
    const base = createCampaignState('general', HERO_PRESETS[0]);
    const store = { campaign: base, undoStack: [], effects: [] };

    const afterXp = campaignReducer(store, {
      type: 'APPLY_DM_RESPONSE',
      response: { narration: 'Grande feito!', skillCheck: null, hpDelta: -4, xpDelta: 120 },
    });
    expect(afterXp.campaign.hero.pendingLevelUps).toBe(1);
    expect(afterXp.campaign.hero.hp).toBe(base.hero.maxHp - 4);
    expect(afterXp.effects.some((e) => e.type === 'sound' && e.cue === 'fanfare')).toBe(true);

    const afterLvl = campaignReducer(afterXp, { type: 'APPLY_LEVEL_UP', stat: 'DES' });
    expect(afterLvl.campaign.hero.level).toBe(2);
    expect(afterLvl.campaign.hero.stats.DES).toBe(base.hero.stats.DES + 1);
    expect(afterLvl.campaign.hero.maxHp).toBeGreaterThan(base.hero.maxHp);

    const afterRest = campaignReducer(afterLvl, { type: 'REST_LONG' });
    expect(afterRest.campaign.hero.hp).toBe(afterRest.campaign.hero.maxHp);
  });

  it('aplica dano ao inimigo ativo, registra bestiário e entrega recompensas ao derrotar', () => {
    const base = createCampaignState('general', HERO_PRESETS[0]);
    const withEnemy = {
      ...base,
      activeEnemy: {
        id: 'e1',
        name: 'Goblin Batedor',
        hp: 6,
        maxHp: 6,
        ac: 11,
        intent: 'Adaga',
        damageDice: 'd4' as const,
        atkBonus: 2,
        xpReward: 40,
        goldReward: 12,
        lootItem: 'Pedra de Amolar',
      },
    };
    const next = campaignReducer(
      { campaign: withEnemy, undoStack: [], effects: [] },
      { type: 'APPLY_DAMAGE_TO_ENEMY', damage: 8, isCrit: true },
    );
    expect(next.campaign.activeEnemy).toBeNull();
    expect(next.campaign.hero.xp).toBe(40);
    expect(next.campaign.hero.currency.gold).toBe(base.hero.currency.gold + 12);
    expect(next.campaign.bestiary[0]?.victories).toBe(1);
  });

  it('controla Testes contra a Morte e fluxo de Herói Caído', () => {
    const base = createCampaignState('general', HERO_PRESETS[0]);
    const dying = { ...base, hero: { ...base.hero, hp: 0 } };
    let st: CampaignStoreState = { campaign: dying, undoStack: [], effects: [] };

    st = campaignReducer(st, { type: 'RECORD_DEATH_SAVE', raw: 1 }); // 2 failures
    expect(st.campaign.hero.deathSaves.failures).toBe(2);
    st = campaignReducer(st, { type: 'RECORD_DEATH_SAVE', raw: 4 }); // 3 failures -> fallen
    expect(st.campaign.heroFallen).toBe(true);

    const woken = campaignReducer(st, { type: 'WAKE_AT_CAMP' });
    expect(woken.campaign.heroFallen).toBe(false);
    expect(woken.campaign.hero.hp).toBeGreaterThanOrEqual(1);
    expect(woken.campaign.hero.currency.gold).toBeLessThan(base.hero.currency.gold);
  });

  it('mantém pilha de undo de turnos e calcula Point Buy / 4d6', () => {
    const base = createCampaignState('general', HERO_PRESETS[0]);
    let st: CampaignStoreState = { campaign: base, undoStack: [], effects: [] };
    st = campaignReducer(st, { type: 'PUSH_PLAYER_MESSAGE', text: 'Explorar ponte' });
    expect(st.undoStack).toHaveLength(1);
    expect(st.campaign.turnCount).toBe(1);

    st = campaignReducer(st, { type: 'UNDO_TURN' });
    expect(st.campaign.turnCount).toBe(0);

    expect(calculatePointBuySpent({ FOR: 10, DES: 10, CON: 10, INT: 10, SAB: 10, CAR: 10 })).toBe(12);
    const rolled = roll4d6DropLowest();
    expect(rolled).toBeGreaterThanOrEqual(3);
    expect(rolled).toBeLessThanOrEqual(18);
  });
});
