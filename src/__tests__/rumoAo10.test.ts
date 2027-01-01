import { describe, expect, it } from 'vitest';
import { CLASSES_55E } from '../data/dnd55e';
import { computeEquipmentTotals, createItem } from '../data/items';
import { createCampaignState, HERO_PRESETS } from '../data/presets';
import {
  calculatePointBuySpent,
  fitPointBuyStats,
  getWeatherDisplayLabel,
  normalizeWeatherForTime,
} from '../data/rules';
import { createEncounterBattle, resolveActiveCompanions } from '../engine/encounterDirector';
import { generateLocalDMResponse } from '../engine/localDm';
import {
  canEquipInSlot,
  computeAcBreakdown,
  computeSkillModifier,
  computeWeaponAttackBonus,
  heroHasArcaneShieldAccess,
} from '../engine/srd52/heroSelectors';
import { generateArenaTiles } from '../engine/tacticalEngine';
import { campaignReducer, type CampaignStoreState } from '../hooks/useCampaignReducer';

function makeStore(overrides: Partial<ReturnType<typeof createCampaignState>> = {}): CampaignStoreState {
  const base = createCampaignState('general', HERO_PRESETS[0], '');
  return {
    campaign: { ...base, ...overrides },
    undoStack: [],
    effects: [],
  };
}

describe('Rumo ao 10/10 — Regressões dos 53 itens', () => {
  it('MARINA-01 / DIEGO-07: APPLY_LEVEL_UP é atômico, impede duplo clique/farm e aceita multiclasse Mago (INT 15)', () => {
    const base = createCampaignState('general', HERO_PRESETS[0], '', {
      archetype: 'Guerreiro',
      stats: { FOR: 15, DES: 12, CON: 14, INT: 15, SAB: 10, CAR: 8 },
    });
    const store = makeStore({
      hero: { ...base.hero, pendingLevelUps: 1, talentPoints: 1 },
    });

    const after1 = campaignReducer(store, {
      type: 'APPLY_LEVEL_UP',
      stat: 'INT',
      multiclassId: 'wizard',
    });
    expect(after1.campaign.hero.level).toBe(2);
    expect(after1.campaign.hero.pendingLevelUps).toBe(0);
    expect(after1.campaign.hero.talentPoints).toBe(2);
    expect(after1.campaign.hero.multiclassLevels?.wizard).toBe(1);

    // Repeating when pendingLevelUps === 0 MUST be a no-op (zero infinite talent farm)
    const after2 = campaignReducer(after1, {
      type: 'APPLY_LEVEL_UP',
      stat: 'INT',
      multiclassId: 'wizard',
    });
    expect(after2.campaign.hero.level).toBe(2);
    expect(after2.campaign.hero.talentPoints).toBe(2);
  });

  it('MARINA-02: Sábio (Iniciado em Magia) concede acesso a Escudo Arcano', () => {
    expect(
      heroHasArcaneShieldAccess({
        archetype: 'Ladino',
        background: 'Sábio',
        originFeat: 'Iniciado em Magia',
        level1Spells: ['Escudo Arcano'],
      }),
    ).toBe(true);
    expect(
      heroHasArcaneShieldAccess({
        archetype: 'Guerreiro',
        background: 'Soldado',
        originFeat: 'Atacante Selvagem',
        level1Spells: [],
      }),
    ).toBe(false);
  });

  it('MARINA-03: Especialização dobra proficiência (2×) e ataque de arma inclui bônus de proficiência', () => {
    const base = createCampaignState('general', HERO_PRESETS[0], '', {
      archetype: 'Ladino',
      stats: { FOR: 8, DES: 16, CON: 12, INT: 14, SAB: 10, CAR: 10 },
      proficiencies: ['Furtividade', 'Percepção'],
      expertises: ['Furtividade'],
    });
    const stealth = computeSkillModifier(base.hero, 'Furtividade');
    expect(stealth.isExpertise).toBe(true);
    expect(stealth.total).toBe(3 + 2 * 2);

    const dagger = createItem('Adaga de Guarda');
    const atk = computeWeaponAttackBonus(base.hero, dagger);
    expect(atk.total).toBeGreaterThanOrEqual(5); // +3 DES +2 Prof (+itemAtk)
    expect(atk.formula).toContain('Prof.');
  });

  it('MARINA-05 / LUCAS-05: Elmo de Ferro concede +1 CA, Bárbaro inicia sem Gibão e Adaga entra em melee/offhand', () => {
    const barb = CLASSES_55E.find((c) => c.key === 'barbaro')!;
    const kitItems = barb.equipmentPackages.flatMap((pk) => Object.values(pk.equipped));
    expect(kitItems.some((n) => /gibão de couro/i.test(n || ''))).toBe(false);

    const base = createCampaignState('general', HERO_PRESETS[0], '', {
      archetype: 'Bárbaro',
      stats: { FOR: 15, DES: 14, CON: 14, INT: 8, SAB: 10, CAR: 10 },
      equipped: {
        head: 'Elmo de Ferro',
        armor: '',
        melee: 'Machado de Batalha',
        ranged: '',
        offhand: '',
        hands: '',
        boots: '',
        relic: '',
      },
    });
    const acNoHelm = computeEquipmentTotals({
      ...base.hero,
      equipped: { ...base.hero.equipped, head: null },
    }).ac;
    const acWithHelm = computeEquipmentTotals(base.hero).ac;
    expect(acWithHelm).toBe(acNoHelm + 1);

    const breakdown = computeAcBreakdown(base.hero);
    expect(breakdown.lines.some((l) => /Defesa Sem Armadura/i.test(l.label))).toBe(true);

    const dagger = createItem('Adaga de Guarda');
    expect(canEquipInSlot(dagger, 'melee')).toBe(true);
    expect(canEquipInSlot(dagger, 'offhand')).toBe(true);
  });

  it('MARINA-06: APPLY_COOK_BUFF altera maxHp de verdade e REST_LONG reverte ao expirar', () => {
    const store = makeStore();
    const initialMax = store.campaign.hero.maxHp;

    const cooked = campaignReducer(store, {
      type: 'APPLY_COOK_BUFF',
      buffLabel: 'Ensopado (+2 PV Máx)',
      heal: 2,
      bonusMaxHp: 2,
      tempHp: 3,
    });
    expect(cooked.campaign.hero.maxHp).toBe(initialMax + 2);
    expect(cooked.campaign.hero.campBuffEffect?.bonusMaxHp).toBe(2);

    const rested = campaignReducer(cooked, { type: 'REST_LONG' });
    expect(rested.campaign.hero.maxHp).toBe(initialMax);
    expect(rested.campaign.hero.campBuffEffect).toBeNull();
  });

  it('CLARA-04: COLLECT_MAP_NODE impede coleta infinita no mesmo nó', () => {
    const store = makeStore();
    const first = campaignReducer(store, {
      type: 'COLLECT_MAP_NODE',
      nodeId: 'node_road',
      material: 'Erva Vermelha',
      qty: 1,
      note: 'Coleta única',
    });
    expect(first.campaign.collectedNodeIds).toContain('node_road');
    const bagCount1 = first.campaign.hero.backpack.length;

    const second = campaignReducer(first, {
      type: 'COLLECT_MAP_NODE',
      nodeId: 'node_road',
      material: 'Erva Vermelha',
      qty: 1,
      note: 'Coleta duplicada',
    });
    expect(second.campaign.hero.backpack.length).toBe(bagCount1);
  });

  it('CLARA-05: ACCEPT_CONTRACT e CLAIM_CONTRACT_REWARD travam bounty_bandits até 3/3 abates', () => {
    const store = makeStore();
    const accepted = campaignReducer(store, {
      type: 'ACCEPT_CONTRACT',
      contractId: 'bounty_bandits',
      title: 'Caçar Bandidos',
      acceptedAtDefeated: 0,
    });
    expect(accepted.campaign.activeContracts).toContain('bounty_bandits');

    const premature = campaignReducer(accepted, {
      type: 'CLAIM_CONTRACT_REWARD',
      contractId: 'bounty_bandits',
      title: 'Caçar Bandidos',
      rewardGold: 45,
      rewardXp: 60,
      factionId: 'guarda',
    });
    // Still blocked until 3 defeats!
    expect(premature.campaign.completedContracts || []).not.toContain('bounty_bandits');

    const readyStore: CampaignStoreState = {
      ...accepted,
      campaign: {
        ...accepted.campaign,
        enemiesDefeated: 3,
      },
    };
    const claimed = campaignReducer(readyStore, {
      type: 'CLAIM_CONTRACT_REWARD',
      contractId: 'bounty_bandits',
      title: 'Caçar Bandidos',
      rewardGold: 45,
      rewardXp: 60,
      factionId: 'guarda',
    });
    expect(claimed.campaign.completedContracts).toContain('bounty_bandits');
    expect(claimed.campaign.hero.currency.gold).toBeGreaterThan(accepted.campaign.hero.currency.gold);
  });

  it('DIEGO-08 / LUCAS-06: fitPointBuyStats mantém Orc + preset <= 27 e scores em [8..15]', () => {
    const illegal = { FOR: 18, DES: 15, CON: 16, INT: 12, SAB: 12, CAR: 12 };
    const fitted = fitPointBuyStats(illegal);
    expect(calculatePointBuySpent(fitted)).toBeLessThanOrEqual(27);
    for (const v of Object.values(fitted)) {
      expect(v).toBeGreaterThanOrEqual(8);
      expect(v).toBeLessThanOrEqual(15);
    }
  });

  it('ARTHUR-01 / ARTHUR-04: EncounterDirector injeta Bram e preserva sourceEnemyId real', () => {
    const base = createCampaignState('general', HERO_PRESETS[0], '');
    const withBram = {
      ...base,
      hero: { ...base.hero, companionId: 'comp_bram' },
    };
    const activeComps = resolveActiveCompanions(withBram);
    expect(activeComps.some((c) => c.id === 'comp_bram' && c.recruited)).toBe(true);

    const malakor = {
      id: 'boss_malakor',
      name: 'Malakor',
      hp: 36,
      maxHp: 36,
      ac: 14,
      intent: 'Ritual Sombrio',
      damageDice: 'd8' as const,
      atkBonus: 4,
      xpReward: 150,
      goldReward: 80,
    };
    const battle = createEncounterBattle(withBram, malakor);
    expect(battle.sourceEnemyId).toBe('boss_malakor');
    expect(battle.isBossEncounter).toBe(true);
    expect(battle.tokens.some((t) => t.team === 'ally')).toBe(true);
  });

  it('RAFAEL-01 / ARTHUR-02 / ARTHUR-03: localDm evita loop do lacre de cera e reage à origem', () => {
    const elf = createCampaignState('general', HERO_PRESETS[0], '', {
      race: 'Elfo',
      archetype: 'Ladino',
      background: 'Sábio',
    });
    const first = generateLocalDMResponse(elf, 'Examinar o lacre de cera da carta');
    expect(first.narration.length).toBeGreaterThan(20);
    const second = generateLocalDMResponse(
      {
        ...elf,
        cluesDiscovered: [first.clueId || `lacre_${elf.scenarioKey}`],
        messages: [
          ...elf.messages,
          { id: 'm1', role: 'dm', text: first.narration, timestamp: Date.now() },
        ],
      },
      'Examinar o lacre de cera da carta novamente',
    );
    expect(second.narration).not.toBe(first.narration);
    expect(second.xpDelta || 0).toBe(0);
  });

  it('RAFAEL-04: normalizeWeatherForTime corrige Noite + Ensolarado para Céu Estrelado', () => {
    expect(normalizeWeatherForTime('Noite', 'Ensolarado').label).toBe('Céu Estrelado');
    expect(getWeatherDisplayLabel('Noite', 'Ensolarado')).toBe('Céu Estrelado');
    expect(getWeatherDisplayLabel('Tarde', 'Ensolarado')).toBe('Ensolarado');
  });

  it('HELENA-01: generateArenaTiles alinha convés seco do navio (5,4) e estrada seca (6..8,0)', () => {
    const shipTiles = generateArenaTiles('ship').flat();
    const centerDeck = shipTiles.find((t) => t.x === 5 && t.y === 4);
    expect(centerDeck?.terrain).not.toBe('water');

    const roadTiles = generateArenaTiles('road').flat();
    for (const x of [6, 7, 8]) {
      const tile = roadTiles.find((t) => t.x === x && t.y === 0);
      expect(tile?.terrain).not.toBe('water');
    }
  });
});
